<script lang="ts" setup>
import type { AiMcpPageReqVO } from '@/api/ai1/mcp'

import { computed, reactive, ref } from 'vue'

import { getBoolDictOptions, getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const emit = defineEmits<{
  search: [data: AiMcpPageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive({
  name: undefined as string | undefined,
  status: undefined as number | undefined,
  publicStatus: undefined as boolean | undefined,
})
const publicStatusOptions = getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)
const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.status !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.COMMON_STATUS, formData.status)}`)
  }
  if (formData.publicStatus !== undefined) {
    conditions.push(`公开:${getDictLabel(DICT_TYPE.INFRA_BOOLEAN_STRING, formData.publicStatus)}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索 MCP'
})

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    name: formData.name || undefined,
    status: formData.status,
    publicStatus: formData.publicStatus,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.name = undefined
  formData.status = undefined
  formData.publicStatus = undefined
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
          MCP 名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入 MCP 名称" clearable />
      </view>
      <yd-search-picker v-model="formData.status" label="状态" :dict-type="DICT_TYPE.COMMON_STATUS" all-option />
      <yd-search-picker v-model="formData.publicStatus" label="是否公开" :columns="publicStatusOptions" all-option />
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
