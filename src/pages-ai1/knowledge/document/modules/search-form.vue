<script lang="ts" setup>
import type { AiKnowledgeDocumentPageReqVO } from '@/api/ai1/knowledge/document'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const emit = defineEmits<{
  search: [data: Omit<AiKnowledgeDocumentPageReqVO, 'knowledgeId'>]
  reset: []
}>()

const visible = ref(false)
const formData = reactive({
  name: undefined as string | undefined,
  processStatus: undefined as number | undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.processStatus !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.AI_KNOWLEDGE_PROCESS_STATUS, formData.processStatus)}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索文档'
})

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    name: formData.name || undefined,
    processStatus: formData.processStatus,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.name = undefined
  formData.processStatus = undefined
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
          文件名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入文件名称" clearable />
      </view>
      <yd-search-picker v-model="formData.processStatus" label="处理状态" :dict-type="DICT_TYPE.AI_KNOWLEDGE_PROCESS_STATUS" all-option />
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
