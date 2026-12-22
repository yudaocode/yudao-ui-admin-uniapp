<!-- 迭代新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { PmsIterationSaveReqVO } from '@/api/pms/pm/iteration'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createIteration, getIteration, updateIteration } from '@/api/pms/pm/iteration'
import ProjectMemberFormPicker from '@/pages-pms/pm/project/components/project-member-form-picker.vue'
import { delay, navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: number | any
  projectId?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新建'}迭代`)
const formLoading = ref(false)
const startTimeVisible = ref(false) // 开始时间选择器显示状态
const endTimeVisible = ref(false) // 结束时间选择器显示状态
const formData = ref<PmsIterationSaveReqVO>({
  id: undefined,
  projectId: parseId(props.projectId) as number,
  name: '',
})
const formSchema = createFormSchema({
  name: [{ required: true, message: '迭代名称不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载迭代详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    formData.value = await getIteration(id)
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
  // 迭代周期校验
  const { startTime, endTime } = formData.value
  if (startTime != null && endTime != null && startTime >= endTime) {
    toast.warning('迭代开始时间必须早于结束时间')
    return
  }

  formLoading.value = true
  try {
    if (formData.value.id) {
      await updateIteration(formData.value)
      toast.success('更新成功')
    } else {
      await createIteration(formData.value)
      toast.success('创建成功')
    }
    uni.$emit('pms:pm:iteration:reload')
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
    <scroll-view scroll-y class="min-h-0 flex-1">
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="迭代名称" title-width="220rpx" prop="name">
            <wd-input
              v-model="formData.name"
              clearable
              placeholder="请输入迭代名称"
              :maxlength="100"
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
          <wd-form-item title="结束时间" title-width="220rpx" prop="endTime">
            <view class="flex items-center justify-end gap-12rpx" @click="endTimeVisible = true">
              <text class="text-28rpx" :class="formData.endTime == null ? 'text-[#999]' : 'text-[#333]'">
                {{ formData.endTime == null ? '请选择结束时间' : formatDateTime(formData.endTime) }}
              </text>
              <text v-if="formData.endTime != null" class="shrink-0 text-26rpx text-[#1677ff]" @click.stop="formData.endTime = undefined">
                清空
              </text>
            </view>
          </wd-form-item>
          <wd-form-item title="迭代目标" title-width="220rpx" prop="target">
            <wd-input
              v-model="formData.target"
              clearable
              placeholder="请输入迭代目标"
              :maxlength="255"
            />
          </wd-form-item>
          <ProjectMemberFormPicker
            v-model="formData.ownerUserId"
            :project-id="parseId(props.projectId) as number"
            label="负责人"
            prop="ownerUserId"
            clearable
          />
          <wd-form-item title="迭代描述" title-width="220rpx" prop="description">
            <wd-textarea
              v-model="formData.description"
              placeholder="请输入迭代描述"
              :maxlength="2000"
              show-word-limit
            />
          </wd-form-item>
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
        title="结束时间"
        @update:model-value="formData.endTime = $event === '' ? undefined : $event"
      />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
