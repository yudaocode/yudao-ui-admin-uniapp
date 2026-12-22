<!-- 定时任务新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiAgentRespVO } from '@/api/ai/agent'
import type { AiAutomationSaveReqVO } from '@/api/ai/automation'
import type { AiWorkflowRespVO } from '@/api/ai/workflow'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleAgentList } from '@/api/ai/agent'
import { createAutomation, getAutomation, updateAutomation } from '@/api/ai/automation'
import { getSimpleWorkflowList } from '@/api/ai/workflow'
import CronTab from '@/components/cron-tab/cron-tab.vue'
import { getIntDictOptions } from '@/hooks/useDict'
import ChannelFormPicker from '@/pages-ai/channel/components/channel-form-picker.vue'
import { delay, navigateBackPlus } from '@/utils'
import { AiAutomationTargetTypeEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}定时任务`)
const formLoading = ref(false)
const formData = ref<Partial<AiAutomationSaveReqVO>>({
  id: undefined,
  name: '',
  description: undefined,
  cronExpression: '0 0 9 * * ?',
  targetType: AiAutomationTargetTypeEnum.AGENT,
  targetId: undefined,
  inputPayload: undefined,
  notifyChannelId: undefined,
  status: CommonStatusEnum.ENABLE,
})
const isAgent = computed(() => formData.value.targetType === AiAutomationTargetTypeEnum.AGENT)
const formSchema = createFormSchema({
  name: [{ required: true, message: '任务名称不能为空' }],
  targetType: [{ required: true, message: '目标类型不能为空' }],
  targetId: [{ required: true, message: '目标不能为空' }],
  inputPayload: [
    { required: () => isAgent.value, message: 'Agent 的触发输入不能为空' },
    {
      // 工作流可为空，填写时必须是 JSON 对象
      validator: (value) => {
        const text = String(value).trim()
        if (isAgent.value) {
          return !!text || 'Agent 的触发输入不能为空'
        }
        if (!text) {
          return true
        }
        try {
          const parsed = JSON.parse(text)
          return (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) || '工作流的触发输入必须是 JSON 对象'
        } catch {
          return '工作流的触发输入必须是 JSON 对象'
        }
      },
    },
  ],
  cronExpression: [{ required: true, message: 'Cron 表达式不能为空' }, { max: 64, message: 'Cron 表达式长度不能超过 64 个字符' }],
  status: [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()
const agentList = ref<AiAgentRespVO[]>([]) // 当前用户可用的 Agent
const workflowList = ref<AiWorkflowRespVO[]>([]) // 当前用户可以正式运行的工作流
const targetOptions = computed(() => isAgent.value ? agentList.value : workflowList.value)
let otherTargetId: number | undefined // 另一种执行对象已选的目标编号，切回时恢复

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/automation/index')
}

/** 加载详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  formLoading.value = true
  try {
    const data = await getAutomation(id)
    // 任务已删除或不属于当前用户时，接口返回空
    if (!data) {
      toast.warning('定时任务不存在')
      return delay(handleBack)
    }
    formData.value = data
  } catch (error) {
    handleBack()
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 切换执行对象：保留触发输入；Agent 和工作流的编号互不通用，暂存当前目标，切回时恢复 */
function handleTargetTypeChange({ value }: { value: unknown }) {
  if (value === formData.value.targetType) {
    return
  }
  formData.value.targetType = value as number
  const targetId = formData.value.targetId
  formData.value.targetId = otherTargetId
  otherTargetId = targetId
  formRef.value?.reset()
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as AiAutomationSaveReqVO
    if (formData.value.id) {
      await updateAutomation(data)
      toast.success('修改成功')
    } else {
      await createAutomation(data)
      toast.success('新增成功')
    }
    uni.$emit('ai:automation:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getSimpleAgentList().then(list => (agentList.value = list))
  getSimpleWorkflowList().then(list => (workflowList.value = list))
  return getDetail()
})
</script>

<template>
  <view class="yd-page-container pb-200rpx">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单区域 -->
    <wd-form ref="formRef" :model="formData" :schema="formSchema">
      <wd-cell-group border>
        <wd-form-item title="任务名称" title-width="220rpx" prop="name">
          <wd-input v-model="formData.name" :maxlength="128" clearable placeholder="请输入任务名称" />
        </wd-form-item>
        <wd-form-item title="任务描述" title-width="220rpx" prop="description">
          <wd-input v-model="formData.description" :maxlength="512" clearable placeholder="请输入任务描述" />
        </wd-form-item>
        <wd-form-item title="执行对象" title-width="220rpx" prop="targetType">
          <wd-radio-group :model-value="formData.targetType" type="button" @change="handleTargetTypeChange">
            <wd-radio v-for="dict in getIntDictOptions(DICT_TYPE.AI_AUTOMATION_TARGET_TYPE)" :key="dict.value" :value="dict.value">
              {{ dict.label }}
            </wd-radio>
          </wd-radio-group>
        </wd-form-item>
        <yd-form-picker
          v-model="formData.targetId"
          :label="isAgent ? 'Agent' : '工作流'"
          label-width="220rpx"
          prop="targetId"
          filterable
          :columns="targetOptions"
          label-key="name"
          value-key="id"
          :placeholder="isAgent ? '请选择 Agent' : '请选择工作流'"
        />
        <wd-form-item title="输入内容" title-width="220rpx" prop="inputPayload">
          <wd-textarea
            v-model="formData.inputPayload"
            :maxlength="10000"
            auto-height
            clearable
            :placeholder="isAgent ? '请输入每次执行时发送给 Agent 的消息' : '请输入开始节点的参数，JSON 对象，例如：{&quot;city&quot;: &quot;杭州&quot;}'"
          />
        </wd-form-item>
        <wd-form-item title="CRON 表达式" title-width="220rpx" prop="cronExpression">
          <CronTab v-model="formData.cronExpression" placeholder="请输入 CRON 表达式" />
        </wd-form-item>
        <ChannelFormPicker
          v-model="formData.notifyChannelId"
          label="推送渠道"
          prop="notifyChannelId"
          placeholder="不选时不推送"
          clearable
        />
        <wd-form-item title="状态" title-width="220rpx" prop="status">
          <wd-radio-group v-model="formData.status" type="button">
            <wd-radio v-for="dict in getIntDictOptions(DICT_TYPE.AI_AUTOMATION_STATUS)" :key="dict.value" :value="dict.value">
              {{ dict.label }}
            </wd-radio>
          </wd-radio-group>
        </wd-form-item>
      </wd-cell-group>
    </wd-form>

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
