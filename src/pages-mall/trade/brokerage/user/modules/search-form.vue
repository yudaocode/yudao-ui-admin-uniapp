<script lang="ts" setup>
import type { BrokerageUserPageReqVO } from '@/api/mall/trade/brokerage/user'

import { computed, reactive, ref } from 'vue'

import { parseId } from '@/utils/id'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { formatDate, formatDateRange } from '@/utils/date'

const emit = defineEmits<{
  search: [data: BrokerageUserPageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive({
  bindUserId: undefined as string | undefined,
  brokerageEnabled: undefined as boolean | undefined,
  createTime: [undefined, undefined] as [number | undefined, number | undefined],
})
const brokerageEnabledOptions = [
  { label: '有资格', value: true },
  { label: '无资格', value: false },
]

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.bindUserId) {
    conditions.push(`推广员:${formData.bindUserId}`)
  }
  if (formData.brokerageEnabled !== undefined) {
    conditions.push(`资格:${formData.brokerageEnabled ? '有' : '无'}`)
  }
  if (formData.createTime?.[0] && formData.createTime?.[1]) {
    conditions.push(`时间:${formatDate(formData.createTime[0])}~${formatDate(formData.createTime[1])}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索分销用户'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    bindUserId: formData.bindUserId ? parseId(formData.bindUserId) : undefined,
    brokerageEnabled: formData.brokerageEnabled,
    createTime: formatDateRange(formData.createTime),
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.bindUserId = undefined
  formData.brokerageEnabled = undefined
  formData.createTime = [undefined, undefined]
  visible.value = false
  emit('reset')
}
</script>

<template>
  <!-- 搜索框入口 -->
  <view @click="visible = true">
    <wd-search :placeholder="placeholder" hide-cancel disabled />
  </view>

  <!-- 搜索弹窗 -->
  <wd-popup
    v-model="visible"
    position="top"
    :custom-style="getTopPopupStyle()"
    :modal-style="getTopPopupModalStyle()"
    @close="visible = false"
  >
    <view class="yd-search-form-container">
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          推广员编号
        </view>
        <wd-input v-model="formData.bindUserId" type="number" placeholder="请输入推广员编号" clearable />
      </view>
      <yd-search-picker v-model="formData.brokerageEnabled" label="推广资格" :columns="brokerageEnabledOptions" all-option />
      <yd-search-date-range v-model="formData.createTime" label="创建时间" />
      <view class="yd-search-form-actions">
        <wd-button class="flex-1" variant="plain" @click="handleReset">
          重置
        </wd-button>
        <wd-button class="flex-1" type="primary" @click="handleSearch">
          搜索
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>
