<script lang="ts" setup>
import type { ErpStockPageReqVO } from '@/api/erp/stock/stock'

import { computed, reactive, ref } from 'vue'

import ProductSearchPicker from '@/pages-erp/product/product/components/product-search-picker.vue'
import WarehouseSearchPicker from '@/pages-erp/stock/warehouse/components/warehouse-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const emit = defineEmits<{
  search: [data: ErpStockPageReqVO]
  reset: []
}>()

const visible = ref(false)
const productPickerRef = ref<InstanceType<typeof ProductSearchPicker>>()
const warehousePickerRef = ref<InstanceType<typeof WarehouseSearchPicker>>()
const formData = reactive({
  productId: undefined as number | undefined,
  warehouseId: undefined as number | undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.productId) {
    conditions.push(`产品:${productPickerRef.value?.format(formData.productId) || formData.productId}`)
  }
  if (formData.warehouseId) {
    conditions.push(`仓库:${warehousePickerRef.value?.format(formData.warehouseId) || formData.warehouseId}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索产品库存'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    productId: formData.productId,
    warehouseId: formData.warehouseId,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.productId = undefined
  formData.warehouseId = undefined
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
      <ProductSearchPicker ref="productPickerRef" v-model="formData.productId" />
      <WarehouseSearchPicker ref="warehousePickerRef" v-model="formData.warehouseId" />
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
