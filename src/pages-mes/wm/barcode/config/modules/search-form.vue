<script lang="ts" setup>
import type { MesWmBarcodeConfigPageReqVO } from '@/api/mes/wm/barcode/config'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const emit = defineEmits<{
  search: [data: MesWmBarcodeConfigPageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive<MesWmBarcodeConfigPageReqVO>({
  format: undefined,
  bizType: undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.format != null) {
    conditions.push(`条码格式:${getDictLabel(DICT_TYPE.MES_WM_BARCODE_FORMAT, formData.format)}`)
  }
  if (formData.bizType != null) {
    conditions.push(`业务类型:${getDictLabel(DICT_TYPE.MES_WM_BARCODE_BIZ_TYPE, formData.bizType)}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索条码配置'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    format: formData.format,
    bizType: formData.bizType,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.format = undefined
  formData.bizType = undefined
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
      <yd-search-picker v-model="formData.format" label="条码格式" :dict-type="DICT_TYPE.MES_WM_BARCODE_FORMAT" all-option />
      <yd-search-picker v-model="formData.bizType" label="业务类型" :dict-type="DICT_TYPE.MES_WM_BARCODE_BIZ_TYPE" all-option />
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
