<script lang="ts" setup>
import type { CrmReceivablePlanPageReqVO } from '@/api/crm/receivable/plan'

import { computed, reactive, ref } from 'vue'

import CustomerSearchPicker from '@/pages-crm/customer/components/customer-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const emit = defineEmits<{
  search: [data: CrmReceivablePlanPageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive<CrmReceivablePlanPageReqVO>({
  customerId: undefined,
  contractNo: undefined,
})
const customerPickerRef = ref<InstanceType<typeof CustomerSearchPicker>>()

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.customerId) {
    conditions.push(`客户:${customerPickerRef.value?.format(formData.customerId) || formData.customerId}`)
  }
  if (formData.contractNo) {
    conditions.push(`合同编号:${formData.contractNo}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索回款计划'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    customerId: formData.customerId,
    contractNo: formData.contractNo,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.customerId = undefined
  formData.contractNo = undefined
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
          合同编号
        </view>
        <wd-input v-model="formData.contractNo" placeholder="请输入合同编号" clearable />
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
