<script lang="ts" setup>
import type { FmsAuxiliaryItemPageReqVO } from '@/api/fms/config/auxiliary/item'

import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const emit = defineEmits<{
  search: [data: Omit<FmsAuxiliaryItemPageReqVO, 'accountSetId' | 'auxiliaryTypeId'>]
  reset: []
}>()

const visible = ref(false)
const formData = reactive({
  search: undefined as string | undefined,
})

const placeholder = computed(() => formData.search ? `关键词:${formData.search}` : '搜索编码或名称')

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', { search: formData.search || undefined })
}

/** 重置搜索条件 */
function handleReset() {
  formData.search = undefined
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
          关键词
        </view>
        <wd-input
          v-model="formData.search"
          placeholder="请输入编码或名称"
          clearable
        />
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
