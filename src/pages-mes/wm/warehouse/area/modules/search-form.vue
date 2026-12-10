<script lang="ts" setup>
import type { MesWmWarehouseAreaPageReqVO } from '@/api/mes/wm/warehouse/area'

import { computed, reactive, ref } from 'vue'

import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const emit = defineEmits<{
  search: [data: MesWmWarehouseAreaPageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive<MesWmWarehouseAreaPageReqVO>({
  code: '',
  name: '',
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.code) {
    conditions.push(`编码:${formData.code}`)
  }
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索库位'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    code: formData.code || undefined,
    name: formData.name || undefined,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.code = ''
  formData.name = ''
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
          库位编码
        </view>
        <wd-input v-model="formData.code" placeholder="请输入库位编码" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          库位名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入库位名称" clearable />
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
