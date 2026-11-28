<template>
  <!-- 思考过程：思考时展开，结束后自动收起一次，之后由用户点击切换 -->
  <view v-if="reasoning">
    <view class="inline-flex items-center gap-8rpx py-6rpx text-24rpx text-[#999]" @click="expanded = !expanded">
      <wd-icon name="arrow-right" size="22rpx" color="#999" :custom-class="expanded ? 'rotate-90 transition-transform' : 'transition-transform'" />
      <text>{{ active ? '思考中' : '思考过程' }}</text>
    </view>
    <view
      v-if="expanded"
      class="mb-12rpx ml-8rpx whitespace-pre-wrap break-all border-l-4rpx border-l-[#eee] border-l-solid pl-20rpx text-24rpx text-[#999] leading-40rpx"
    >
      {{ reasoning }}
    </view>
  </view>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  reasoning?: string // 思考过程
  active?: boolean // 是否正在思考
}>(), {
  reasoning: '',
  active: false,
})

const expanded = ref(props.active) // 当前是否展开；历史消息默认收起

/** 思考结束时，自动收起一次 */
watch(() => props.active, (active) => {
  if (!active) {
    expanded.value = false
  }
})
</script>
