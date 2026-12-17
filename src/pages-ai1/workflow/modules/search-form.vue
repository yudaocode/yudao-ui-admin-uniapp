<script lang="ts" setup>
import type { AiWorkflowPageReqVO } from '@/api/ai1/workflow'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { WORKFLOW_PUBLIC_STATUS_OPTIONS, WORKFLOW_PUBLISHED_OPTIONS } from '@/pages-ai1/workflow/utils'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const emit = defineEmits<{
  search: [data: AiWorkflowPageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive({
  name: undefined as string | undefined,
  code: undefined as string | undefined,
  published: undefined as boolean | undefined,
  publicStatus: undefined as boolean | undefined,
  status: undefined as number | undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.code) {
    conditions.push(`标识:${formData.code}`)
  }
  if (formData.published !== undefined) {
    conditions.push(formData.published ? '已发布' : '未发布')
  }
  if (formData.publicStatus !== undefined) {
    conditions.push(formData.publicStatus ? '已公开' : '未公开')
  }
  if (formData.status !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.COMMON_STATUS, formData.status)}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索我的工作流'
})

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    name: formData.name || undefined,
    code: formData.code || undefined,
    published: formData.published,
    publicStatus: formData.publicStatus,
    status: formData.status,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.name = undefined
  formData.code = undefined
  formData.published = undefined
  formData.publicStatus = undefined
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
          名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入工作流名称" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          标识
        </view>
        <wd-input v-model="formData.code" placeholder="请输入工作流标识" clearable />
      </view>
      <yd-search-picker v-model="formData.published" label="发布状态" :columns="WORKFLOW_PUBLISHED_OPTIONS" all-option />
      <yd-search-picker v-model="formData.publicStatus" label="公开状态" :columns="WORKFLOW_PUBLIC_STATUS_OPTIONS" all-option />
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
