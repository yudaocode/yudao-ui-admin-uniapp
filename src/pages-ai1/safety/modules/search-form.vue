<script lang="ts" setup>
import type { AiSensitiveWordConfigPageReqVO } from '@/api/ai1/safety'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const emit = defineEmits<{
  search: [data: AiSensitiveWordConfigPageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive({
  name: undefined as string | undefined,
  category: undefined as number | undefined,
  status: undefined as number | undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.category !== undefined) {
    conditions.push(`分类:${getDictLabel(DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY, formData.category)}`)
  }
  if (formData.status !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.COMMON_STATUS, formData.status)}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索敏感词配置'
})

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    name: formData.name || undefined,
    category: formData.category,
    status: formData.status,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.name = undefined
  formData.category = undefined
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
          配置名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入配置名称" clearable />
      </view>
      <yd-search-picker v-model="formData.category" label="分类" :dict-type="DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY" all-option />
      <yd-search-picker v-model="formData.status" label="状态" :dict-type="DICT_TYPE.COMMON_STATUS" all-option />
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
