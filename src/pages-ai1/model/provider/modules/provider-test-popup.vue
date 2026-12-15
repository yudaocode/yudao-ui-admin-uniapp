<script lang="ts" setup>
import type { AiModelProviderConnectRespVO, AiModelProviderRespVO } from '@/api/ai1/model/provider'

import { ref, watch } from 'vue'

import { testModelProvider } from '@/api/ai1/model/provider'
import { DICT_TYPE } from '@/utils/constants'
import { formatMsDuration } from '@/utils/date'

const props = defineProps<{
  modelValue: boolean
  provider?: AiModelProviderRespVO // 测试的供应商
}>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const visible = ref(false)
const loading = ref(false)
const result = ref<AiModelProviderConnectRespVO>() // 测试结果

/** 执行连通测试 */
async function handleTest() {
  if (!props.provider?.id) {
    return
  }
  result.value = undefined
  loading.value = true
  try {
    result.value = await testModelProvider(props.provider.id)
  } finally {
    loading.value = false
  }
}

/** 关闭弹窗 */
function handleClose() {
  emit('update:modelValue', false)
}

/** 打开时执行测试 */
watch(() => props.modelValue, (value) => {
  visible.value = value
  if (value) {
    handleTest()
  }
}, { immediate: true })
</script>

<template>
  <wd-popup v-model="visible" position="bottom" closable custom-style="border-radius: 24rpx 24rpx 0 0;" @close="handleClose">
    <view class="p-32rpx">
      <view class="mb-24rpx text-32rpx text-[#333] font-semibold">
        连通测试结果
      </view>
      <view v-if="loading" class="py-60rpx text-center text-26rpx text-[#999]">
        测试中...
      </view>
      <template v-else-if="result">
        <!-- 连通结论 -->
        <view
          class="mb-20rpx rounded-12rpx px-24rpx py-20rpx text-28rpx"
          :class="result.connectable ? 'bg-[#f6ffed] text-[#52c41a]' : 'bg-[#fff2f0] text-[#f5222d]'"
        >
          {{ result.connectable ? '连接成功' : '连接失败' }}
        </view>
        <!-- 测试明细 -->
        <wd-cell-group border>
          <wd-cell title="模型供应商" :value="provider?.name" />
          <wd-cell title="耗时" :value="formatMsDuration(result.elapsedMs)" />
          <wd-cell title="HTTP 状态码" :value="result.httpCode === 0 ? '0（网络异常，未收到响应）' : result.httpCode" />
          <wd-cell title="是否连通">
            <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="result.connectable" />
          </wd-cell>
        </wd-cell-group>
        <view class="mt-20rpx text-24rpx text-[#999]">
          测试过程
        </view>
        <view class="mt-8rpx max-h-400rpx overflow-auto whitespace-pre-wrap break-all rounded-12rpx bg-[#f7f8fa] p-20rpx text-24rpx text-[#333]">
          {{ result.message }}
        </view>
      </template>
    </view>
  </wd-popup>
</template>
