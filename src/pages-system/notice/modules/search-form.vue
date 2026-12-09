<script lang="ts" setup>
import type { NoticePageReqVO } from '@/api/system/notice'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const emit = defineEmits<{
  search: [data: NoticePageReqVO]
  reset: []
}>()

const visible = ref(false) // 搜索弹窗显示状态
const formData = reactive<NoticePageReqVO>({
  title: undefined,
  status: undefined,
}) // 搜索表单数据

/** 生成搜索提示 */
const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.title) {
    conditions.push(`公告标题:${formData.title}`)
  }
  if (formData.status !== undefined) {
    conditions.push(`公告状态:${getDictLabel(DICT_TYPE.COMMON_STATUS, formData.status)}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索通知公告'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', { ...formData })
}

/** 重置搜索条件 */
function handleReset() {
  formData.title = undefined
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
          公告标题
        </view>
        <wd-input
          v-model="formData.title"
          placeholder="请输入公告标题"
          clearable
        />
      </view>
      <yd-search-picker v-model="formData.status" label="公告状态" :dict-type="DICT_TYPE.COMMON_STATUS" all-option />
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
