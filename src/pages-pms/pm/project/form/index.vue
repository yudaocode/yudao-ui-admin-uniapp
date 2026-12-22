<!-- 项目新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { PmsProjectSaveReqVO } from '@/api/pms/pm/project'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createProject, getProject, updateProject } from '@/api/pms/pm/project'
import UserFormPicker from '@/components/system-select/user-form-picker.vue'
import { PmsProjectLevel, PmsProjectType } from '@/utils/constants'
import { delay, navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'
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
const title = computed(() => `${props.id ? '编辑' : '新增'}项目`)
const formLoading = ref(false)
const formData = ref<PmsProjectSaveReqVO>({
  id: undefined,
  name: '',
  type: PmsProjectType.GENERAL,
  level: PmsProjectLevel.NORMAL,
  description: '',
  openStatus: false,
  icon: 'ep:folder', // 移动端不提供图标选择，默认文件夹图标
  memberUserIds: [],
})
const startTimeVisible = ref(false) // 开始时间选择器显示状态
const endTimeVisible = ref(false) // 截止时间选择器显示状态
const formSchema = createFormSchema({
  type: [{ required: true, message: '请选择项目类型' }],
  name: [{ required: true, message: '请输入项目名称' }],
  openStatus: [{ required: true, message: '请选择项目可见范围' }],
})
const formRef = ref<FormInstance>()

const projectTypeTip = computed(() =>
  formData.value.type === PmsProjectType.AGILE
    ? '适合敏捷研发协作，提供需求、迭代、任务、缺陷和甘特图。'
    : '适合日常任务协作，提供项目概况、任务和甘特图。',
)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-pms/pm/project/list/index')
}

/** 加载项目详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    formData.value = await getProject(id)
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value?.id) {
    return
  }
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  // 项目时间范围校验
  const { startTime, endTime } = formData.value
  if (startTime != null && endTime != null && startTime >= endTime) {
    toast.warning('开始时间必须早于截止时间')
    return
  }

  formLoading.value = true
  try {
    if (formData.value.id) {
      await updateProject(formData.value)
      toast.success('修改成功')
    } else {
      await createProject(formData.value)
      toast.success('新增成功')
    }
    uni.$emit('pms:pm:project:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item v-if="!props.id" title="项目类型" title-width="220rpx" prop="type">
            <wd-radio-group v-model="formData.type" type="button">
              <wd-radio :value="PmsProjectType.GENERAL">
                通用项目
              </wd-radio>
              <wd-radio :value="PmsProjectType.AGILE">
                敏捷开发项目
              </wd-radio>
            </wd-radio-group>
            <view class="mt-12rpx text-24rpx text-[#999]">
              {{ projectTypeTip }}
            </view>
          </wd-form-item>
          <wd-form-item title="项目名称" title-width="220rpx" prop="name">
            <wd-input
              v-model="formData.name"
              clearable
              placeholder="请输入项目名称"
              :maxlength="31"
            />
          </wd-form-item>
          <wd-form-item title="开始时间" title-width="220rpx" prop="startTime">
            <view class="flex items-center justify-end gap-12rpx" @click="startTimeVisible = true">
              <text class="text-28rpx" :class="formData.startTime == null ? 'text-[#999]' : 'text-[#333]'">
                {{ formData.startTime == null ? '请选择开始时间' : formatDateTime(formData.startTime) }}
              </text>
              <text v-if="formData.startTime != null" class="shrink-0 text-26rpx text-[#1677ff]" @click.stop="formData.startTime = undefined">
                清空
              </text>
            </view>
          </wd-form-item>
          <wd-form-item title="截止时间" title-width="220rpx" prop="endTime">
            <view class="flex items-center justify-end gap-12rpx" @click="endTimeVisible = true">
              <text class="text-28rpx" :class="formData.endTime == null ? 'text-[#999]' : 'text-[#333]'">
                {{ formData.endTime == null ? '请选择截止时间' : formatDateTime(formData.endTime) }}
              </text>
              <text v-if="formData.endTime != null" class="shrink-0 text-26rpx text-[#1677ff]" @click.stop="formData.endTime = undefined">
                清空
              </text>
            </view>
          </wd-form-item>
          <wd-form-item title="项目描述" title-width="220rpx" prop="description">
            <wd-textarea
              v-model="formData.description"
              placeholder="请输入项目描述"
              :maxlength="500"
              show-word-limit
            />
          </wd-form-item>
          <wd-form-item title="可见范围" title-width="220rpx" prop="openStatus">
            <wd-radio-group v-model="formData.openStatus" type="button">
              <wd-radio :value="false">
                私有
              </wd-radio>
              <wd-radio :value="true">
                公开
              </wd-radio>
            </wd-radio-group>
            <view class="mt-12rpx text-24rpx text-[#999]">
              {{ formData.openStatus ? '公开：所有人可查看，只有项目成员可以编辑' : '私有：只有项目成员可以查看' }}
            </view>
          </wd-form-item>
          <UserFormPicker
            v-if="!props.id && !formData.openStatus"
            v-model="formData.memberUserIds"
            type="checkbox"
            label="项目成员"
            label-width="220rpx"
            prop="memberUserIds"
            placeholder="请选择项目成员；创建人会自动加入"
          />
        </wd-cell-group>
      </wd-form>
      <wd-datetime-picker
        v-model:visible="startTimeVisible"
        :model-value="formData.startTime ?? ''"
        type="datetime"
        title="开始时间"
        @update:model-value="formData.startTime = $event === '' ? undefined : $event"
      />
      <wd-datetime-picker
        v-model:visible="endTimeVisible"
        :model-value="formData.endTime ?? ''"
        type="datetime"
        title="截止时间"
        @update:model-value="formData.endTime = $event === '' ? undefined : $event"
      />
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
