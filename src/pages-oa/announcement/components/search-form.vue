<script lang="ts" setup>
import type { OaAnnouncementPageReqVO } from '@/api/oa/announcement'

import { computed, reactive, ref } from 'vue'

import { getDictLabel, getIntDictOptions } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateRange } from '@/utils/date'

const props = defineProps<{
  showReadStatus?: boolean // 是否展示阅读状态筛选（我收到的）
}>()

const emit = defineEmits<{
  search: [data: OaAnnouncementPageReqVO]
  reset: []
}>()

const visible = ref(false) // 搜索弹窗显示状态
const formData = reactive({
  title: undefined as string | undefined,
  type: undefined as number | undefined,
  priority: undefined as number | undefined,
  readStatus: undefined as boolean | undefined,
  createTime: [undefined, undefined] as [number | undefined, number | undefined],
}) // 搜索表单数据
const readStatusOptions = [
  { label: '未读', value: false },
  { label: '已读', value: true },
]

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.title) {
    conditions.push(`标题:${formData.title}`)
  }
  if (formData.type !== undefined) {
    conditions.push(`类型:${getDictLabel(DICT_TYPE.OA_ANNOUNCEMENT_TYPE, formData.type)}`)
  }
  if (formData.priority !== undefined) {
    conditions.push(`优先级:${getDictLabel(DICT_TYPE.OA_PRIORITY, formData.priority)}`)
  }
  if (props.showReadStatus && formData.readStatus !== undefined) {
    conditions.push(`阅读:${formData.readStatus ? '已读' : '未读'}`)
  }
  if (formData.createTime?.[0] && formData.createTime?.[1]) {
    conditions.push(`时间:${formatDate(formData.createTime[0])}~${formatDate(formData.createTime[1])}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索公告'
})

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    title: formData.title || undefined,
    type: formData.type,
    priority: formData.priority,
    readStatus: props.showReadStatus ? formData.readStatus : undefined,
    createTime: formatDateRange(formData.createTime),
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.title = undefined
  formData.type = undefined
  formData.priority = undefined
  formData.readStatus = undefined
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
          公告标题
        </view>
        <wd-input
          v-model="formData.title"
          placeholder="请输入公告标题"
          clearable
        />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          公告类型
        </view>
        <yd-search-picker
          v-model="formData.type"
          :columns="getIntDictOptions(DICT_TYPE.OA_ANNOUNCEMENT_TYPE)"
          all-option
          all-label="全部类型"
          placeholder="请选择公告类型"
        />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          优先级
        </view>
        <yd-search-picker
          v-model="formData.priority"
          :columns="getIntDictOptions(DICT_TYPE.OA_PRIORITY)"
          all-option
          all-label="全部优先级"
          placeholder="请选择优先级"
        />
      </view>
      <yd-search-picker v-if="showReadStatus" v-model="formData.readStatus" label="阅读状态" :columns="readStatusOptions" all-option />
      <yd-search-date-range v-model="formData.createTime" label="发布时间" />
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
