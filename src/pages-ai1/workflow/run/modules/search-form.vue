<script lang="ts" setup>
import type { AiWorkflowRunPageReqVO } from '@/api/ai1/workflow/run'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateRange } from '@/utils/date'

const emit = defineEmits<{
  search: [data: Omit<AiWorkflowRunPageReqVO, 'workflowId'>]
  reset: []
}>()

const DEBUG_OPTIONS = [
  { label: '正式运行', value: false },
  { label: '草稿调试', value: true },
] // 运行类型

const visible = ref(false)
const formData = reactive({
  status: undefined as number | undefined,
  debug: undefined as boolean | undefined,
  startTime: [undefined, undefined] as [number | undefined, number | undefined],
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.status !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.AI_WORKFLOW_RUN_STATUS, formData.status)}`)
  }
  if (formData.debug !== undefined) {
    conditions.push(formData.debug ? '草稿调试' : '正式运行')
  }
  if (formData.startTime[0] && formData.startTime[1]) {
    conditions.push(`开始:${formatDate(formData.startTime[0])}~${formatDate(formData.startTime[1])}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索运行记录'
})

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    status: formData.status,
    debug: formData.debug,
    startTime: formatDateRange(formData.startTime),
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.status = undefined
  formData.debug = undefined
  formData.startTime = [undefined, undefined]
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
      <yd-search-picker v-model="formData.status" label="状态" :dict-type="DICT_TYPE.AI_WORKFLOW_RUN_STATUS" all-option />
      <yd-search-picker v-model="formData.debug" label="运行类型" :columns="DEBUG_OPTIONS" all-option />
      <yd-search-date-range v-model="formData.startTime" label="开始时间" />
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
