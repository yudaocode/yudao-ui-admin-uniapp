<script lang="ts" setup>
import type { IotProductPageReqVO } from '@/api/iot/product/product'

import { computed, reactive, ref } from 'vue'

import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const emit = defineEmits<{ search: [data: IotProductPageReqVO], reset: [] }>()
const visible = ref(false)
const formData = reactive({
  name: undefined as string | undefined,
  productKey: undefined as string | undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.productKey) {
    conditions.push(`Key:${formData.productKey}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索产品'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    name: formData.name || undefined,
    productKey: formData.productKey || undefined,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.name = undefined
  formData.productKey = undefined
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
          产品名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入产品名称" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          ProductKey
        </view>
        <wd-input v-model="formData.productKey" placeholder="请输入产品标识" clearable />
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
