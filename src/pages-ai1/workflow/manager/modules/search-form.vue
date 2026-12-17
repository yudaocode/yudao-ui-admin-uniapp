<script lang="ts" setup>
import type { AiWorkflowPageReqVO } from '@/api/ai1/workflow'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { WORKFLOW_PUBLIC_STATUS_OPTIONS, WORKFLOW_PUBLISHED_OPTIONS } from '@/pages-ai1/workflow/utils'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateRange } from '@/utils/date'

const emit = defineEmits<{
  search: [data: AiWorkflowPageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive({
  code: undefined as string | undefined,
  name: undefined as string | undefined,
  status: undefined as number | undefined,
  published: undefined as boolean | undefined,
  publicStatus: undefined as boolean | undefined,
  createTime: [undefined, undefined] as [number | undefined, number | undefined],
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.code) {
    conditions.push(`标识:${formData.code}`)
  }
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.status !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.COMMON_STATUS, formData.status)}`)
  }
  if (formData.published !== undefined) {
    conditions.push(formData.published ? '已发布' : '未发布')
  }
  if (formData.publicStatus !== undefined) {
    conditions.push(formData.publicStatus ? '已公开' : '未公开')
  }
  if (formData.createTime[0] && formData.createTime[1]) {
    conditions.push(`时间:${formatDate(formData.createTime[0])}~${formatDate(formData.createTime[1])}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索工作流'
})

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    code: formData.code || undefined,
    name: formData.name || undefined,
    status: formData.status,
    published: formData.published,
    publicStatus: formData.publicStatus,
    createTime: formatDateRange(formData.createTime),
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.code = undefined
  formData.name = undefined
  formData.status = undefined
  formData.published = undefined
  formData.publicStatus = undefined
  formData.createTime = [undefined, undefined]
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
          流程标识
        </view>
        <wd-input v-model="formData.code" placeholder="请输入流程标识" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          流程名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入流程名称" clearable />
      </view>
      <yd-search-picker v-model="formData.published" label="发布状态" :columns="WORKFLOW_PUBLISHED_OPTIONS" all-option />
      <yd-search-picker v-model="formData.publicStatus" label="公开状态" :columns="WORKFLOW_PUBLIC_STATUS_OPTIONS" all-option />
      <yd-search-picker v-model="formData.status" label="状态" :dict-type="DICT_TYPE.COMMON_STATUS" all-option />
      <yd-search-date-range v-model="formData.createTime" label="创建时间" />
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
