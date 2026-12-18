<script lang="ts" setup>
import type { PmsIterationRespVO } from '@/api/pms/pm/iteration'

import { ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { startIteration } from '@/api/pms/pm/iteration'

const emit = defineEmits<{ success: [] }>() // 开始成功事件，供父级刷新

const toast = useToast()
const visible = ref(false)
const submitting = ref(false)
const iterationId = ref(0)
const startTime = ref<Date>() // 开始时间
const endTime = ref<Date>() // 结束时间

/** 打开弹窗（回显迭代已有周期） */
function open(iteration: PmsIterationRespVO) {
  if (!iteration.id) {
    return
  }
  iterationId.value = iteration.id
  startTime.value = iteration.startTime
  endTime.value = iteration.endTime
  visible.value = true
}

/** 确认开始迭代 */
async function handleSubmit() {
  if (!startTime.value || !endTime.value) {
    toast.warning('迭代周期不能为空')
    return
  }
  submitting.value = true
  try {
    await startIteration({
      id: iterationId.value,
      startTime: startTime.value,
      endTime: endTime.value,
    })
    toast.success('迭代已开始')
    visible.value = false
    emit('success')
  } finally {
    submitting.value = false
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <!-- 开始迭代弹窗 -->
  <wd-popup v-model="visible" position="bottom" root-portal custom-style="border-radius: 24rpx 24rpx 0 0;">
    <view class="p-32rpx">
      <view class="mb-24rpx text-center text-32rpx text-[#333] font-semibold">
        开始迭代
      </view>
      <wd-cell-group border>
        <wd-cell title="开始时间" title-width="200rpx">
          <wd-datetime-picker :model-value="startTime ?? ''" type="datetime" placeholder="请选择开始时间" @update:model-value="startTime = $event === '' ? undefined : $event" />
        </wd-cell>
        <wd-cell title="结束时间" title-width="200rpx">
          <wd-datetime-picker :model-value="endTime ?? ''" type="datetime" placeholder="请选择结束时间" @update:model-value="endTime = $event === '' ? undefined : $event" />
        </wd-cell>
      </wd-cell-group>
      <view class="mt-32rpx flex gap-24rpx">
        <wd-button class="flex-1" variant="plain" @click="visible = false">
          取消
        </wd-button>
        <wd-button class="flex-1" type="primary" :loading="submitting" @click="handleSubmit">
          确定
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>
