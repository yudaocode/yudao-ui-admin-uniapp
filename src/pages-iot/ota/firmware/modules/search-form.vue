<script lang="ts" setup>
import type { IotOtaFirmwarePageReqVO } from '@/api/iot/ota/firmware'

import { computed, reactive, ref } from 'vue'

import ProductSearchPicker from '@/pages-iot/product/product/components/product-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { formatDate, formatDateRange } from '@/utils/date'

const emit = defineEmits<{
  search: [data: IotOtaFirmwarePageReqVO]
  reset: []
}>()

const visible = ref(false)
const productPickerRef = ref<InstanceType<typeof ProductSearchPicker>>()
const formData = reactive({
  name: undefined as string | undefined,
  productId: undefined as number | undefined,
  createTime: [undefined, undefined] as [number | undefined, number | undefined],
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.name) {
    conditions.push(`固件名称:${formData.name}`)
  }
  if (formData.productId) {
    conditions.push(`产品:${productPickerRef.value?.format(formData.productId) || formData.productId}`)
  }
  if (formData.createTime?.[0] && formData.createTime?.[1]) {
    conditions.push(`时间:${formatDate(formData.createTime[0])}~${formatDate(formData.createTime[1])}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索固件'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    name: formData.name || undefined,
    productId: formData.productId,
    createTime: formatDateRange(formData.createTime),
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.name = undefined
  formData.productId = undefined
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
          固件名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入固件名称" clearable />
      </view>
      <ProductSearchPicker ref="productPickerRef" v-model="formData.productId" label="所属产品" />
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
