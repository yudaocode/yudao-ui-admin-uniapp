<script lang="ts" setup>
import type { AiToolPageReqVO } from '@/api/ai1/tool'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const props = defineProps<{
  showPublicStatus?: boolean // 是否展示「是否公开」条件：控制台使用
}>()

const emit = defineEmits<{
  search: [data: AiToolPageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive({
  name: undefined as string | undefined,
  type: undefined as number | undefined,
  status: undefined as number | undefined,
  publicStatus: undefined as boolean | undefined,
})
const publicStatusColumns = [
  { label: '已公开', value: true },
  { label: '未公开', value: false },
]

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.type !== undefined) {
    conditions.push(`类型:${getDictLabel(DICT_TYPE.AI_SCRIPT_TYPE, formData.type)}`)
  }
  if (formData.status !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.COMMON_STATUS, formData.status)}`)
  }
  if (props.showPublicStatus && formData.publicStatus !== undefined) {
    conditions.push(formData.publicStatus ? '已公开' : '未公开')
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索工具'
})

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    name: formData.name || undefined,
    type: formData.type,
    status: formData.status,
    publicStatus: props.showPublicStatus ? formData.publicStatus : undefined,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.name = undefined
  formData.type = undefined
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
          工具名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入工具名称" clearable />
      </view>
      <yd-search-picker v-model="formData.type" label="脚本类型" :dict-type="DICT_TYPE.AI_SCRIPT_TYPE" all-option />
      <yd-search-picker v-model="formData.status" label="状态" :dict-type="DICT_TYPE.COMMON_STATUS" all-option />
      <yd-search-picker
        v-if="showPublicStatus"
        v-model="formData.publicStatus"
        label="是否公开"
        :columns="publicStatusColumns"
        all-option
      />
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
