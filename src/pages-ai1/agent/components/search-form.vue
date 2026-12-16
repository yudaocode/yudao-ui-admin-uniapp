<script lang="ts" setup>
import type { AiAgentPageReqVO } from '@/api/ai1/agent'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const props = withDefaults(defineProps<{
  showStatus?: boolean // 是否展示状态筛选：我的、控制台使用，市场不使用
  showPublicStatus?: boolean // 是否展示公开筛选：仅控制台使用
}>(), {
  showStatus: true,
  showPublicStatus: false,
})

const emit = defineEmits<{
  search: [data: AiAgentPageReqVO]
  reset: []
}>()

const publicStatusOptions = [
  { label: '已公开', value: true },
  { label: '未公开', value: false },
]
const visible = ref(false)
const formData = reactive({
  name: undefined as string | undefined,
  category: undefined as number | undefined,
  status: undefined as number | undefined,
  publicStatus: undefined as boolean | undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.category !== undefined) {
    conditions.push(`分类:${getDictLabel(DICT_TYPE.AI_AGENT_CATEGORY, formData.category)}`)
  }
  if (props.showStatus && formData.status !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.COMMON_STATUS, formData.status)}`)
  }
  if (props.showPublicStatus && formData.publicStatus !== undefined) {
    conditions.push(formData.publicStatus ? '已公开' : '未公开')
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索 Agent'
})

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    name: formData.name || undefined,
    category: formData.category,
    status: props.showStatus ? formData.status : undefined,
    publicStatus: props.showPublicStatus ? formData.publicStatus : undefined,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.name = undefined
  formData.category = undefined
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
          Agent 名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入 Agent 名称" clearable />
      </view>
      <yd-search-picker v-model="formData.category" label="分类" :dict-type="DICT_TYPE.AI_AGENT_CATEGORY" all-option />
      <yd-search-picker v-if="showStatus" v-model="formData.status" label="状态" :dict-type="DICT_TYPE.COMMON_STATUS" all-option />
      <yd-search-picker v-if="showPublicStatus" v-model="formData.publicStatus" label="是否公开" :columns="publicStatusOptions" all-option />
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
