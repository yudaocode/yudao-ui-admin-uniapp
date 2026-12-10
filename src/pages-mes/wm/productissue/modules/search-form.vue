<script lang="ts" setup>
import type { MesWmProductIssuePageReqVO } from '@/api/mes/wm/product-issue'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateRange } from '@/utils/date'

const emit = defineEmits<{
  search: [data: MesWmProductIssuePageReqVO]
  reset: []
}>()

const visible = ref(false)
const issueDateRange = ref<[number | undefined, number | undefined]>()
const formData = reactive<MesWmProductIssuePageReqVO>({
  code: '',
  name: '',
  status: undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.code) {
    conditions.push(`编号:${formData.code}`)
  }
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (issueDateRange.value?.length === 2) {
    conditions.push('领料日期')
  }
  if (formData.status != null) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.MES_WM_PRODUCT_ISSUE_STATUS, formData.status)}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索生产领料'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    code: formData.code || undefined,
    name: formData.name || undefined,
    issueDate: formatDateRange(issueDateRange.value),
    status: formData.status,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.code = ''
  formData.name = ''
  formData.status = undefined
  issueDateRange.value = undefined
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
          领料单编号
        </view>
        <wd-input v-model="formData.code" placeholder="请输入领料单编号" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          领料单名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入领料单名称" clearable />
      </view>
      <yd-search-date-range v-model="issueDateRange" label="领料日期" />
      <yd-search-picker v-model="formData.status" label="单据状态" :dict-type="DICT_TYPE.MES_WM_PRODUCT_ISSUE_STATUS" all-option />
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
