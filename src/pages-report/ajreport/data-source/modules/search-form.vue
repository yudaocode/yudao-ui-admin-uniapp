<script lang="ts" setup>
import type { AjDataSourcePageReqVO } from '@/api/report/ajreport/data-source'

import { computed, reactive, ref } from 'vue'

import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const emit = defineEmits<{
  search: [data: AjDataSourcePageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive({
  name: undefined as string | undefined,
  code: undefined as string | undefined,
}) // 搜索表单数据：弹窗内的草稿
const appliedData = ref({ ...formData }) // 已生效的筛选：搜索或重置后才更新

const placeholder = computed(() => {
  const { name, code } = appliedData.value
  const conditions: string[] = []
  if (name) {
    conditions.push(`名称:${name}`)
  }
  if (code) {
    conditions.push(`编码:${code}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索数据源'
}) // 按已生效的筛选展示，未提交的草稿不展示

/** 关闭弹窗：未提交的草稿恢复为已生效的筛选 */
function handleClose() {
  visible.value = false
  Object.assign(formData, appliedData.value)
}

/** 搜索按钮操作 */
function handleSearch() {
  appliedData.value = { ...formData }
  visible.value = false
  emit('search', {
    name: formData.name || undefined,
    code: formData.code || undefined,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.name = undefined
  formData.code = undefined
  appliedData.value = { ...formData }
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
    @close="handleClose"
  >
    <view class="yd-search-form-container">
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          名称
        </view>
        <wd-input
          v-model="formData.name"
          placeholder="请输入名称"
          clearable
        />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          编码
        </view>
        <wd-input
          v-model="formData.code"
          placeholder="请输入编码"
          clearable
        />
      </view>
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
