<!-- 请假申请发起和编辑页 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { BpmOALeaveCreateReqVO, BpmOALeaveUpdateReqVO } from '@/api/bpm/oa/leave'
import type { BpmApprovalDetailActivityNode } from '@/api/bpm/process-instance'

import { computed, onMounted, ref, watch } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getProcessDefinition } from '@/api/bpm/definition'
import { createLeave, getLeave, updateLeave } from '@/api/bpm/oa/leave'
import { getApprovalDetail } from '@/api/bpm/process-instance'
import ProcessInstanceTimeline from '@/pages-bpm/process-instance/components/time-line.vue'
import { delay, navigateBackPlus } from '@/utils'
import { BpmCandidateStrategyEnum, BpmNodeIdEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: number | string
  type?: string
}>()

const isUpdate = computed(() => props.type === 'update')

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const dialog = useDialog()
const title = computed(() => (isUpdate.value ? '编辑请假' : '发起请假'))
const formLoading = ref(false)
const originalData = ref<Record<string, unknown>>({})
const processTimeLineLoading = ref(false) // 流程预览加载状态

// 流程相关数据
const processDefineKey = 'oa_leave'
const processDefinitionId = ref('')
const activityNodes = ref<BpmApprovalDetailActivityNode[]>([])
const startUserSelectTasks = ref<any[]>([]) // 发起人需要选择审批人的用户任务列表
const startUserSelectAssignees = ref<any>({})
const tempStartUserSelectAssignees = ref<any>({}) // 临时保存的审批人数据
let previewPromise: Promise<void> | undefined // 进行中的流程预览重算

const formData = ref<Partial<BpmOALeaveCreateReqVO>>({
  type: undefined,
  startTime: undefined,
  endTime: undefined,
  reason: undefined,
})
const formSchema = createFormSchema({
  type: [{ required: true, message: '请选择请假类型' }],
  startTime: [{ required: true, message: '请选择开始时间' }],
  endTime: [{ required: true, message: '请选择结束时间' }],
  reason: [{ required: true, message: '请输入请假原因' }],
})
const formRef = ref<FormInstance>()
const pickerVisible = ref<Record<string, boolean>>({})

const leaveDays = computed(() => {
  if (!formData.value.startTime || !formData.value.endTime) {
    return 0
  }
  return Math.floor((Number(formData.value.endTime) - Number(formData.value.startTime)) / (1000 * 60 * 60 * 24))
})

/** 编辑模式只提交业务编号和发生变化的业务字段 */
async function handleUpdate() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  const data: BpmOALeaveUpdateReqVO = {
    id,
  }
  // 仅提交发生变化的业务字段，避免覆盖未编辑的数据
  for (const field of ['type', 'reason', 'startTime', 'endTime'] as const) {
    if (formData.value[field] !== originalData.value[field]) {
      Object.assign(data, { [field]: formData.value[field] })
    }
  }
  formLoading.value = true
  try {
    await updateLeave(data)
    toast.success('保存成功')
    uni.redirectTo({ url: `/pages-bpm/oa/leave/detail/index?id=${id}` })
  } finally {
    formLoading.value = false
  }
}

/** 返回上一页 */
async function handleBack() {
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要返回吗？请先保存您填写的信息！',
    })
  } catch {
    return
  }
  navigateBackPlus('/pages-bpm/oa/leave/index')
}

/** 加载流程审批详情 */
async function getProcessApprovalDetail() {
  if (!processDefinitionId.value) {
    return
  }

  processTimeLineLoading.value = true
  try {
    const data = await getApprovalDetail({
      processDefinitionId: processDefinitionId.value,
      activityId: BpmNodeIdEnum.START_USER_NODE_ID,
      processVariablesStr: JSON.stringify({
        day: leaveDays.value,
      }),
    })

    if (!data) {
      toast.show('查询不到审批详情信息！')
      return
    }

    // 获取审批节点，显示 Timeline 的数据
    activityNodes.value = data.activityNodes || []

    // 获取发起人自选的任务
    startUserSelectTasks.value = data.activityNodes?.filter(
      (node: BpmApprovalDetailActivityNode) =>
        BpmCandidateStrategyEnum.START_USER_SELECT === node.candidateStrategy,
    ) || []

    // 恢复之前的选择审批人
    if (startUserSelectTasks.value.length > 0) {
      for (const node of startUserSelectTasks.value) {
        startUserSelectAssignees.value[node.id]
          = tempStartUserSelectAssignees.value[node.id]
            && tempStartUserSelectAssignees.value[node.id].length > 0
            ? tempStartUserSelectAssignees.value[node.id]
            : []
      }
    }
  } finally {
    processTimeLineLoading.value = false
  }
}

/** 选择审批人确认 */
function selectUserConfirm(id: string, userList: any[]) {
  startUserSelectAssignees.value[id] = userList?.map((item: any) => item.id) || []
}

/** 刷新流程预览 */
function refreshPreview() {
  tempStartUserSelectAssignees.value = { ...startUserSelectAssignees.value }
  startUserSelectAssignees.value = {}
  previewPromise = getProcessApprovalDetail()
  return previewPromise
}

/** 提交前等待流程预览，失败返回 false */
async function flushPreview(): Promise<boolean> {
  if (!previewPromise) {
    refreshPreview()
  }
  try {
    await previewPromise
    return true
  } catch {
    previewPromise = undefined
    return false
  }
}

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  if (formData.value.startTime! >= formData.value.endTime!) {
    toast.show('结束时间必须大于开始时间')
    return
  }

  if (isUpdate.value) {
    await handleUpdate()
    return
  }

  // 提交前等待流程预览
  const previewOk = await flushPreview()
  if (!previewOk) {
    toast.show('流程预览加载失败，请重试')
    return
  }

  // 校验指定审批人
  if (startUserSelectTasks.value.length > 0) {
    for (const userTask of startUserSelectTasks.value) {
      if (
        Array.isArray(startUserSelectAssignees.value[userTask.id])
        && startUserSelectAssignees.value[userTask.id].length === 0
      ) {
        toast.show(`请选择${userTask.name}的审批人`)
        return
      }
    }
  }

  formLoading.value = true
  try {
    const submitData = { ...formData.value } as BpmOALeaveCreateReqVO
    // 设置指定审批人
    if (startUserSelectTasks.value.length > 0) {
      submitData.startUserSelectAssignees = startUserSelectAssignees.value
    }

    await createLeave(submitData)
    toast.success('提交成功')
    uni.$emit('bpm:oa-leave:reload')
    uni.$emit('bpm:task:reload')
    delay(() => navigateBackPlus('/pages-bpm/oa/leave/index'))
  } finally {
    formLoading.value = false
  }
}

/** 表单数据变化时重新预测流程节点 */
watch(
  () => [formData.value.startTime, formData.value.endTime, formData.value.type],
  (newValue, oldValue) => {
    if (!oldValue || !oldValue.some(v => v !== undefined)) {
      return
    }
    if (newValue && newValue.some(v => v !== undefined)) {
      refreshPreview()
    }
  },
  { deep: true },
)

/** 编辑或重新发起时回填请假信息 */
async function getDetail(id: number) {
  const data = await getLeave(id)
  formData.value.type = data.type
  formData.value.reason = data.reason
  formData.value.startTime = data.startTime
  formData.value.endTime = data.endTime
  originalData.value = {
    type: data.type,
    reason: data.reason,
    startTime: data.startTime,
    endTime: data.endTime,
  }
}

/** 初始化 */
onMounted(async () => {
  if (isUpdate.value || props.id != null) {
    const id = parseId(props.id)
    if (!id) {
      return navigateBackPlus('/pages-bpm/oa/leave/index')
    }
    await getDetail(id)
  }
  // 编辑模式只加载业务数据，不需要流程预览
  if (isUpdate.value) {
    return
  }

  // 获取流程定义详情
  const processDefinitionDetail = await getProcessDefinition(undefined, processDefineKey)
  if (!processDefinitionDetail) {
    toast.show('OA 请假的流程模型未配置，请检查！')
    return
  }
  processDefinitionId.value = processDefinitionDetail.id

  // 获取流程审批详情
  previewPromise = getProcessApprovalDetail()
  await previewPromise
})
</script>

<template>
  <view class="yd-page-container pb-[76rpx]">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />
    <view class="mx-24rpx mt-24rpx overflow-hidden rounded-16rpx bg-white">
      <!-- 表单 -->
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border title="请假信息">
          <yd-form-picker
            v-model="formData.type"
            label="请假类型"
            prop="type"
            :dict-type="DICT_TYPE.BPM_OA_LEAVE_TYPE"
            placeholder="请选择请假类型"
          />
          <wd-form-item
            title="开始时间"
            title-width="200rpx"
            prop="startTime"
            is-link
            :value="formatDateTime(formData.startTime)"
            placeholder="请选择开始时间"
            @click="pickerVisible.startTime = true"
          />
          <wd-datetime-picker
            v-model:visible="pickerVisible.startTime"
            :model-value="formData.startTime ?? ''"
            title="请选择开始时间"
            @update:model-value="formData.startTime = $event === '' ? undefined : $event"
          />
          <wd-form-item
            title="结束时间"
            title-width="200rpx"
            prop="endTime"
            is-link
            :value="formatDateTime(formData.endTime)"
            placeholder="请选择结束时间"
            @click="pickerVisible.endTime = true"
          />
          <wd-datetime-picker
            v-model:visible="pickerVisible.endTime"
            :model-value="formData.endTime ?? ''"
            title="请选择结束时间"
            @update:model-value="formData.endTime = $event === '' ? undefined : $event"
          />
          <wd-form-item title="请假原因" title-width="200rpx" prop="reason">
            <wd-textarea
              v-model="formData.reason"
              placeholder="请输入请假原因"
              :maxlength="200"
              show-word-limit
            />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
    </view>
    <!-- 流程预览卡片 -->
    <view v-if="!isUpdate" class="mx-24rpx mb-120rpx mt-24rpx rounded-16rpx bg-white">
      <view class="p-24rpx">
        <view class="mb-16rpx flex items-center justify-between">
          <text class="text-28rpx text-[#333] font-bold">流程预览</text>
          <wd-loading v-if="processTimeLineLoading" size="32rpx" />
        </view>

        <!-- 流程时间线 -->
        <ProcessInstanceTimeline
          v-if="activityNodes.length > 0"
          :activity-nodes="activityNodes"
          :show-status-icon="false"
          @select-user-confirm="selectUserConfirm"
        />

        <!-- 无流程数据提示 -->
        <view v-else-if="!processTimeLineLoading" class="py-40rpx text-center">
          <text class="text-24rpx text-[#999]">暂无流程预览数据</text>
        </view>
      </view>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button type="primary" class="flex-1" :loading="formLoading" @click="handleSubmit">
          {{ isUpdate ? '保存' : '提交' }}
        </wd-button>
      </view>
    </view>
  </view>
</template>
