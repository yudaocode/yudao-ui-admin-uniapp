<template>
  <!-- 三维数值：X / Y / Z，失焦或点击加减时提交 -->
  <view class="grid grid-cols-3 w-full gap-8rpx">
    <view v-for="axis in AXES" :key="axis" class="flex flex-col items-center">
      <wd-input-number
        :model-value="value[axis]"
        :min="min"
        :max="max"
        :step="step"
        :precision="precision"
        :disabled="disabled"
        :immediate-change="false"
        :update-on-init="false"
        input-width="88rpx"
        @change="({ value: next }) => handleChange(axis, next)"
      />
      <text class="mt-4rpx text-20rpx text-[#999]">{{ AXIS_LABELS[axis] }}</text>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { Vec3 } from '../director'

const props = withDefaults(defineProps<{
  value: Vec3 // 当前值
  min?: number // 最小值
  max?: number // 最大值
  step?: number // 步长
  precision?: number // 小数位数
  disabled?: boolean // 是否禁用
}>(), {
  min: -100,
  max: 100,
  step: 0.1,
  precision: 2,
  disabled: false,
})

const emit = defineEmits<{
  change: [value: Vec3] // 修改后的三维数值
}>()

const AXES = [0, 1, 2] as const
const AXIS_LABELS = ['X', 'Y', 'Z']

/** 修改一个分量：空值不提交 */
function handleChange(axis: 0 | 1 | 2, next: number | string) {
  const number = Number(next)
  if (next === '' || !Number.isFinite(number)) {
    return
  }
  const value = [...props.value] as Vec3
  value[axis] = number
  emit('change', value)
}
</script>
