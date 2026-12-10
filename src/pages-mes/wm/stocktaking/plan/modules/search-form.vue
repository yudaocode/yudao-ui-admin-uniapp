<script lang="ts" setup>
import type { MesWmStockTakingPlanPageReqVO } from '@/api/mes/wm/stocktaking/plan'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { computed, reactive, ref } from 'vue'

import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const emit = defineEmits<{
  search: [data: MesWmStockTakingPlanPageReqVO]
  reset: []
}>()

const visible = ref(false)
const typeSearchPickerRef = ref<YdSearchPickerExpose>()
const statusSearchPickerRef = ref<YdSearchPickerExpose>()
const formData = reactive<MesWmStockTakingPlanPageReqVO>({
  code: undefined,
  name: undefined,
  type: undefined,
  status: undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.code) {
    conditions.push(`编码:${formData.code}`)
  }
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.type != null) {
    conditions.push(`类型:${typeSearchPickerRef.value?.format(formData.type) || formData.type}`)
  }
  if (formData.status != null) {
    conditions.push(`状态:${statusSearchPickerRef.value?.format(formData.status) || formData.status}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索盘点方案'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    ...formData,
    type: formData.type,
    status: formData.status,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.code = undefined
  formData.name = undefined
  formData.type = undefined
  formData.status = undefined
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
          方案编码
        </view>
        <wd-input v-model="formData.code" placeholder="请输入方案编码" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          方案名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入方案名称" clearable />
      </view>
      <yd-search-picker
        ref="typeSearchPickerRef"
        v-model="formData.type"
        label="盘点类型"
        :dict-type="DICT_TYPE.MES_WM_STOCK_TAKING_TYPE"
        all-option
      />
      <yd-search-picker
        ref="statusSearchPickerRef"
        v-model="formData.status"
        label="状态"
        :dict-type="DICT_TYPE.COMMON_STATUS"
        all-option
      />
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
