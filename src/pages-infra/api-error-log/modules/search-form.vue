<script lang="ts" setup>
import type { ApiErrorLogPageReqVO } from '@/api/infra/api-error-log'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateRange } from '@/utils/date'

const emit = defineEmits<{
  search: [data: ApiErrorLogPageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive({
  userId: undefined as number | undefined,
  applicationName: undefined as string | undefined,
  requestUrl: undefined as string | undefined,
  userType: undefined as number | undefined,
  processStatus: undefined as number | undefined,
  exceptionTime: [undefined, undefined] as [number | undefined, number | undefined],
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.userId) {
    conditions.push(`用户编号:${formData.userId}`)
  }
  if (formData.applicationName) {
    conditions.push(`应用名:${formData.applicationName}`)
  }
  if (formData.requestUrl) {
    conditions.push(`地址:${formData.requestUrl}`)
  }
  if (formData.userType !== undefined) {
    conditions.push(`类型:${getDictLabel(DICT_TYPE.USER_TYPE, formData.userType)}`)
  }
  if (formData.processStatus !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.INFRA_API_ERROR_LOG_PROCESS_STATUS, formData.processStatus)}`)
  }
  if (formData.exceptionTime?.[0] && formData.exceptionTime?.[1]) {
    conditions.push(`时间:${formatDate(formData.exceptionTime[0])}~${formatDate(formData.exceptionTime[1])}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索日志'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    ...formData,
    userType: formData.userType,
    processStatus: formData.processStatus,
    exceptionTime: formatDateRange(formData.exceptionTime),
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.userId = undefined
  formData.applicationName = undefined
  formData.requestUrl = undefined
  formData.userType = undefined
  formData.processStatus = undefined
  formData.exceptionTime = [undefined, undefined]
  visible.value = false
  emit('reset')
}
</script>

<template>
  <!-- 搜索框入口 -->
  <view @click="visible = true">
    <wd-search :placeholder="placeholder" hide-cancel disabled />
  </view>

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
          用户编号
        </view>
        <wd-input
          v-model="formData.userId"
          placeholder="请输入用户编号"
          clearable
        />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          应用名
        </view>
        <wd-input
          v-model="formData.applicationName"
          placeholder="请输入应用名"
          clearable
        />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          请求地址
        </view>
        <wd-input
          v-model="formData.requestUrl"
          placeholder="请输入请求地址"
          clearable
        />
      </view>
      <yd-search-picker
        v-model="formData.userType"
        label="用户类型"
        :dict-type="DICT_TYPE.USER_TYPE"
        all-option
      />
      <yd-search-picker v-model="formData.processStatus" label="处理状态" :dict-type="DICT_TYPE.INFRA_API_ERROR_LOG_PROCESS_STATUS" all-option />
      <yd-search-date-range v-model="formData.exceptionTime" label="异常时间" />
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
