<script lang="ts" setup>
import type { AiOcrPageReqVO } from '@/api/ai1/ocr'

import { computed, reactive, ref } from 'vue'

import UserSearchPicker from '@/components/system-select/user-search-picker.vue'
import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { AiOcrStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateRange } from '@/utils/date'

const emit = defineEmits<{
  search: [data: AiOcrPageReqVO]
  reset: []
}>()

const statusColumns = [
  { label: '识别成功', value: AiOcrStatusEnum.SUCCESS },
  { label: '识别失败', value: AiOcrStatusEnum.FAIL },
]

const visible = ref(false)
const userPickerRef = ref<InstanceType<typeof UserSearchPicker>>()
const formData = reactive({
  userId: undefined as number | undefined,
  platform: undefined as string | undefined,
  status: undefined as number | undefined,
  fileName: undefined as string | undefined,
  createTime: [undefined, undefined] as [number | undefined, number | undefined],
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.userId) {
    conditions.push(`用户:${userPickerRef.value?.format(formData.userId) || formData.userId}`)
  }
  if (formData.platform) {
    conditions.push(`平台:${getDictLabel(DICT_TYPE.AI_PLATFORM, formData.platform)}`)
  }
  if (formData.status !== undefined) {
    conditions.push(`状态:${statusColumns.find(item => item.value === formData.status)?.label}`)
  }
  if (formData.fileName) {
    conditions.push(`文件名:${formData.fileName}`)
  }
  if (formData.createTime[0] && formData.createTime[1]) {
    conditions.push(`时间:${formatDate(formData.createTime[0])}~${formatDate(formData.createTime[1])}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索识别记录'
})

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    userId: formData.userId,
    platform: formData.platform || undefined,
    status: formData.status,
    fileName: formData.fileName || undefined,
    createTime: formatDateRange(formData.createTime),
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.userId = undefined
  formData.platform = undefined
  formData.status = undefined
  formData.fileName = undefined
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
      <UserSearchPicker ref="userPickerRef" v-model="formData.userId" label="用户" placeholder="请选择用户" />
      <yd-search-picker v-model="formData.platform" label="平台" :dict-type="DICT_TYPE.AI_PLATFORM" dict-kind="str" all-option />
      <yd-search-picker v-model="formData.status" label="状态" :columns="statusColumns" all-option />
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          文件名
        </view>
        <wd-input v-model="formData.fileName" placeholder="请输入文件名" clearable />
      </view>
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
