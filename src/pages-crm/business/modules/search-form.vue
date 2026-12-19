<script lang="ts" setup>
import type { CrmBusinessPageReqVO } from '@/api/crm/business'

import { computed, reactive, ref } from 'vue'

import CustomerSearchPicker from '@/pages-crm/customer/components/customer-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const emit = defineEmits<{
  search: [data: CrmBusinessPageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive<CrmBusinessPageReqVO>({
  name: undefined,
  customerId: undefined,
})
const customerPickerRef = ref<InstanceType<typeof CustomerSearchPicker>>()

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.customerId) {
    conditions.push(`客户:${customerPickerRef.value?.format(formData.customerId) || formData.customerId}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索商机'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    name: formData.name,
    customerId: formData.customerId,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.name = undefined
  formData.customerId = undefined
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
  <wd-popup v-model="visible" position="top" :custom-style="getTopPopupStyle()" :modal-style="getTopPopupModalStyle()" @close="visible = false">
    <view class="yd-search-form-container">
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          商机名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入商机名称" clearable />
      </view>
      <CustomerSearchPicker ref="customerPickerRef" v-model="formData.customerId" />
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
