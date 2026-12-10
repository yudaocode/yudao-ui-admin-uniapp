<script lang="ts" setup>
import type { MesMdVendorPageReqVO } from '@/api/mes/md/vendor'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const emit = defineEmits<{
  search: [data: MesMdVendorPageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive<MesMdVendorPageReqVO>({
  code: undefined,
  name: undefined,
  nickname: undefined,
  englishName: undefined,
  status: undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.code) {
    conditions.push(`编码:${formData.code}`)
  }
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.nickname) {
    conditions.push(`简称:${formData.nickname}`)
  }
  if (formData.englishName) {
    conditions.push(`英文:${formData.englishName}`)
  }
  if (formData.status !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.COMMON_STATUS, formData.status)}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索供应商'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    code: formData.code || undefined,
    name: formData.name || undefined,
    nickname: formData.nickname || undefined,
    englishName: formData.englishName || undefined,
    status: formData.status,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.code = undefined
  formData.name = undefined
  formData.nickname = undefined
  formData.englishName = undefined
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
          供应商编码
        </view>
        <wd-input v-model="formData.code" placeholder="请输入供应商编码" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          供应商名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入供应商名称" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          供应商简称
        </view>
        <wd-input v-model="formData.nickname" placeholder="请输入供应商简称" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          英文名称
        </view>
        <wd-input v-model="formData.englishName" placeholder="请输入英文名称" clearable />
      </view>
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
