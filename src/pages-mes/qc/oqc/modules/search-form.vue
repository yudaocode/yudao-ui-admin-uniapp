<script lang="ts" setup>
import type { MesQcOqcPageReqVO } from '@/api/mes/qc/oqc'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import ClientSearchPicker from '@/pages-mes/md/client/components/client-search-picker.vue'
import ItemSearchPicker from '@/pages-mes/md/item/components/item-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const emit = defineEmits<{
  search: [data: MesQcOqcPageReqVO]
  reset: []
}>()

const visible = ref(false)
const clientSearchPickerRef = ref<InstanceType<typeof ClientSearchPicker>>()
const itemSearchPickerRef = ref<InstanceType<typeof ItemSearchPicker>>()
const formData = reactive<MesQcOqcPageReqVO>({
  code: '',
  clientId: undefined,
  batchCode: '',
  itemId: undefined,
  checkResult: undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.code) {
    conditions.push(`编号:${formData.code}`)
  }
  if (formData.clientId != null) {
    conditions.push(`客户:${clientSearchPickerRef.value?.format(formData.clientId) || formData.clientId}`)
  }
  if (formData.batchCode) {
    conditions.push(`批次:${formData.batchCode}`)
  }
  if (formData.itemId != null) {
    conditions.push(`物料:${itemSearchPickerRef.value?.format(formData.itemId) || formData.itemId}`)
  }
  if (formData.checkResult != null) {
    conditions.push(`结果:${getDictLabel(DICT_TYPE.MES_QC_CHECK_RESULT, formData.checkResult) || formData.checkResult}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索出货检验单（OQC）'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    code: formData.code || undefined,
    clientId: formData.clientId,
    batchCode: formData.batchCode || undefined,
    itemId: formData.itemId,
    checkResult: formData.checkResult,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.code = ''
  formData.clientId = undefined
  formData.batchCode = ''
  formData.itemId = undefined
  formData.checkResult = undefined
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
          检验单编号
        </view>
        <wd-input v-model="formData.code" placeholder="请输入检验单编号" clearable />
      </view>
      <ClientSearchPicker ref="clientSearchPickerRef" v-model="formData.clientId" label="客户" placeholder="请选择客户" />
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          批次号
        </view>
        <wd-input v-model="formData.batchCode" placeholder="请输入批次号" clearable />
      </view>
      <ItemSearchPicker ref="itemSearchPickerRef" v-model="formData.itemId" label="产品物料" placeholder="请选择产品物料" title="选择产品物料" />
      <yd-search-picker v-model="formData.checkResult" label="检测结果" :dict-type="DICT_TYPE.MES_QC_CHECK_RESULT" all-option />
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
