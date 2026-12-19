<!-- 流程取消页 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'

import { computed, onMounted, reactive, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { cancelProcessInstanceByStartUser } from '@/api/bpm/process-instance'
import { delay, navigateBackPlus } from '@/utils'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  processInstanceId: string
  taskId?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const processInstanceId = computed(() => props.processInstanceId)
const taskId = computed(() => props.taskId)
const toast = useToast()
const formLoading = ref(false)
const formData = reactive({
  cancelReason: '',
})
const formSchema = createFormSchema({
  cancelReason: [{ required: true, message: '取消理由不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  const backUrl = taskId.value
    ? `/pages-bpm/process-instance/detail/index?id=${processInstanceId.value}&taskId=${taskId.value}`
    : `/pages-bpm/process-instance/detail/index?id=${processInstanceId.value}`
  navigateBackPlus(backUrl)
}

/** 提交表单 */
async function handleSubmit() {
  if (formLoading.value) {
    return
  }
  // 提交成功后保持锁定直到返回，避免重复取消
  formLoading.value = true
  let submitted = false
  try {
    // 校验表单
    const { valid } = await formRef.value!.validate()
    if (!valid) {
      return
    }
    // 提交请求
    await cancelProcessInstanceByStartUser(
      processInstanceId.value,
      formData.cancelReason,
    )
    submitted = true
    toast.success('流程取消成功')
    uni.$emit('bpm:processInstance:reload')
    uni.$emit('bpm:task:reload')
    delay(handleBack)
  } finally {
    if (!submitted) {
      formLoading.value = false
    }
  }
}

/** 初始化 */
onMounted(() => {
  if (!props.processInstanceId) {
    toast.show('参数错误')
  }
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="取消流程"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单 -->
    <view class="p-24rpx">
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <!-- 友情提醒 -->
          <view class="mb-24rpx border border-[#ffd591] rounded-16rpx bg-[#fff7e6] p-24rpx">
            <view class="mb-12rpx flex items-center">
              <wd-icon name="exclamation-circle" color="#faad14" size="32rpx" />
              <text class="ml-12rpx text-28rpx text-[#faad14] font-bold">友情提醒</text>
            </view>
            <text class="text-26rpx text-[#666]">取消后，该审批流程将自动结束。</text>
          </view>

          <wd-form-item prop="cancelReason" title="取消理由：" title-width="180rpx">
            <wd-textarea
              v-model="formData.cancelReason"
              placeholder="请输入取消理由"
              :maxlength="500"
              show-word-limit
              clearable
            />
          </wd-form-item>
        </wd-cell-group>
        <!-- 底部操作 -->
        <view class="mt-48rpx">
          <wd-button
            type="primary"
            block
            :loading="formLoading"
            :disabled="formLoading"
            @click="handleSubmit"
          >
            确认取消
          </wd-button>
        </view>
      </wd-form>
    </view>
  </view>
</template>
