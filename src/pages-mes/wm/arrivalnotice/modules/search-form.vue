<script lang="ts" setup>
import type { MesWmArrivalNoticePageReqVO } from '@/api/mes/wm/arrival-notice'

import { computed, reactive, ref } from 'vue'

import VendorSearchPicker from '@/pages-mes/md/vendor/components/vendor-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { formatDateRange } from '@/utils/date'

const emit = defineEmits<{
  search: [data: MesWmArrivalNoticePageReqVO]
  reset: []
}>()

const visible = ref(false)
const vendorSearchPickerRef = ref<InstanceType<typeof VendorSearchPicker>>() // 供应商搜索选择器
const arrivalDateRange = ref<[number | undefined, number | undefined]>()
const formData = reactive<MesWmArrivalNoticePageReqVO>({
  code: '',
  name: '',
  purchaseOrderCode: '',
  vendorId: undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.code) {
    conditions.push(`编号:${formData.code}`)
  }
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.purchaseOrderCode) {
    conditions.push(`采购订单:${formData.purchaseOrderCode}`)
  }
  if (formData.vendorId != null) {
    conditions.push(`供应商:${vendorSearchPickerRef.value?.format(formData.vendorId) || formData.vendorId}`)
  }
  if (arrivalDateRange.value?.length === 2) {
    conditions.push('到货日期')
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索到货通知'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    code: formData.code || undefined,
    name: formData.name || undefined,
    purchaseOrderCode: formData.purchaseOrderCode || undefined,
    vendorId: formData.vendorId,
    arrivalDate: formatDateRange(arrivalDateRange.value),
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.code = ''
  formData.name = ''
  formData.purchaseOrderCode = ''
  formData.vendorId = undefined
  arrivalDateRange.value = undefined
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
          通知单编号
        </view>
        <wd-input
          v-model="formData.code"
          placeholder="请输入通知单编号"
          clearable
        />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          通知单名称
        </view>
        <wd-input
          v-model="formData.name"
          placeholder="请输入通知单名称"
          clearable
        />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          采购订单编号
        </view>
        <wd-input
          v-model="formData.purchaseOrderCode"
          placeholder="请输入采购订单编号"
          clearable
        />
      </view>
      <VendorSearchPicker ref="vendorSearchPickerRef" v-model="formData.vendorId" label="供应商" placeholder="请选择供应商" />
      <yd-search-date-range v-model="arrivalDateRange" label="到货日期" />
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
