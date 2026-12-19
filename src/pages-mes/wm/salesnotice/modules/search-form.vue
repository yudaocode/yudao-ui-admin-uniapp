<script lang="ts" setup>
import type { MesWmSalesNoticePageReqVO } from '@/api/mes/wm/sales-notice'

import { computed, reactive, ref } from 'vue'

import ClientSearchPicker from '@/pages-mes/md/client/components/client-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const emit = defineEmits<{
  search: [data: MesWmSalesNoticePageReqVO]
  reset: []
}>()

const visible = ref(false)
const clientSearchPickerRef = ref<InstanceType<typeof ClientSearchPicker>>()
const formData = reactive<MesWmSalesNoticePageReqVO>({
  code: undefined,
  name: undefined,
  salesOrderCode: undefined,
  clientId: undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.code) {
    conditions.push(`编号:${formData.code}`)
  }
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.salesOrderCode) {
    conditions.push(`销售订单:${formData.salesOrderCode}`)
  }
  if (formData.clientId != null) {
    conditions.push(`客户:${clientSearchPickerRef.value?.format(formData.clientId) || formData.clientId}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索发货通知'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    code: formData.code || undefined,
    name: formData.name || undefined,
    salesOrderCode: formData.salesOrderCode || undefined,
    clientId: formData.clientId,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.code = undefined
  formData.name = undefined
  formData.salesOrderCode = undefined
  formData.clientId = undefined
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
          销售订单编号
        </view>
        <wd-input
          v-model="formData.salesOrderCode"
          placeholder="请输入销售订单编号"
          clearable
        />
      </view>
      <ClientSearchPicker ref="clientSearchPickerRef" v-model="formData.clientId" label="客户" placeholder="请选择客户" />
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
