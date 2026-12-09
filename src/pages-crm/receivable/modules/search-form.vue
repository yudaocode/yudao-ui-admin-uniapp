<script lang="ts" setup>
import type { CrmReceivablePageReqVO } from '@/api/crm/receivable'

import { computed, reactive, ref } from 'vue'

import CustomerSearchPicker from '@/pages-crm/customer/components/customer-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const emit = defineEmits<{
  search: [data: CrmReceivablePageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive<CrmReceivablePageReqVO>({
  customerId: undefined,
  no: undefined,
})
const customerPickerRef = ref<InstanceType<typeof CustomerSearchPicker>>()

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.customerId) {
    conditions.push(`客户:${customerPickerRef.value?.format(formData.customerId) || formData.customerId}`)
  }
  if (formData.no) {
    conditions.push(`编号:${formData.no}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索回款'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    customerId: formData.customerId,
    no: formData.no,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.customerId = undefined
  formData.no = undefined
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
      <CustomerSearchPicker ref="customerPickerRef" v-model="formData.customerId" />
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          回款编号
        </view>
        <wd-input v-model="formData.no" placeholder="请输入回款编号" clearable />
      </view>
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
