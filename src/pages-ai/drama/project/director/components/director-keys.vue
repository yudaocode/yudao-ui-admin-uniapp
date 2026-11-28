<template>
  <!-- 关键帧：对应 PC 端时间轴上的关键帧点；点击跳转，当前帧的关键帧可移动、复制、删除 -->
  <view>
    <view class="mb-12rpx text-26rpx text-[#666]">
      关键帧（点击跳转）
    </view>
    <scroll-view scroll-x class="whitespace-nowrap">
      <view
        v-for="item in keys"
        :key="item.frame"
        class="mr-12rpx inline-block rounded-full px-20rpx py-6rpx text-24rpx"
        :class="item.frame === frame ? 'bg-[#1677ff] text-white' : 'bg-[#f2f3f5] text-[#666]'"
        @click="emit('seek', item.frame)"
      >
        {{ item.frame }}
      </view>
    </scroll-view>
    <view class="mt-16rpx flex gap-16rpx">
      <wd-button class="flex-1" size="small" variant="plain" :disabled="!current || disabled" @click="handleMove(false)">
        移动到…
      </wd-button>
      <wd-button class="flex-1" size="small" variant="plain" :disabled="!current || disabled" @click="handleMove(true)">
        复制到…
      </wd-button>
      <wd-button class="flex-1" size="small" variant="plain" type="danger" :disabled="!frame || disabled" @click="emit('delete')">
        删除本帧关键帧
      </wd-button>
    </view>
    <view v-if="!current" class="mt-8rpx text-22rpx text-[#999]">
      当前帧没有关键帧：修改属性或点击「添加关键帧」时记录
    </view>
  </view>
</template>

<script lang="ts" setup>
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { computed } from 'vue'

const props = defineProps<{
  keys: { frame: number }[] // 关键帧
  frame: number // 当前帧
  disabled: boolean // 是否禁止修改：对象已锁定
}>()

const emit = defineEmits<{
  seek: [frame: number] // 跳到关键帧
  move: [from: number, to: number, copy: boolean] // 移动、复制当前帧的关键帧
  delete: [] // 删除当前帧的关键帧
}>()

const dialog = useDialog()
const current = computed(() => props.keys.some(item => item.frame === props.frame)) // 当前帧是否有关键帧

/** 移动、复制当前帧的关键帧到指定帧 */
async function handleMove(copy: boolean) {
  let to: number
  try {
    const result = await dialog.prompt({
      title: copy ? '复制关键帧' : '移动关键帧',
      msg: `第 ${props.frame} 帧${copy ? '复制' : '移动'}到`,
      inputProps: { type: 'number', placeholder: '目标帧' },
      inputValidate: value => /^\d+$/.test(String(value ?? '')) || '请输入帧数',
    })
    to = Number(result.value)
  } catch {
    return
  }
  emit('move', props.frame, to, copy)
}
</script>
