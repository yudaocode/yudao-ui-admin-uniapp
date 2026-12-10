<script lang="ts" setup>
import type { MesTmToolTypePageReqVO } from '@/api/mes/tm/tool/type'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const emit = defineEmits<{ search: [data: MesTmToolTypePageReqVO], reset: [] }>()
const visible = ref(false)
const formData = reactive({
  code: undefined as string | undefined,
  name: undefined as string | undefined,
  maintenType: undefined,
})
const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.code) {
    conditions.push(`编码:${formData.code}`)
  }
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.maintenType !== undefined) {
    conditions.push(`保养:${getDictLabel(DICT_TYPE.MES_TM_MAINTEN_TYPE, formData.maintenType)}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索工具类型'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    code: formData.code || undefined,
    name: formData.name || undefined,
    maintenType: formData.maintenType,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.code = undefined
  formData.name = undefined
  formData.maintenType = undefined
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
  <wd-popup v-model="visible" position="top" :custom-style="getTopPopupStyle()" :modal-style="getTopPopupModalStyle()" @close="visible = false">
    <view class="yd-search-form-container">
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          类型编码
        </view>
        <wd-input v-model="formData.code" placeholder="请输入类型编码" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          类型名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入类型名称" clearable />
      </view>
      <yd-search-picker v-model="formData.maintenType" label="保养维护类型" :dict-type="DICT_TYPE.MES_TM_MAINTEN_TYPE" all-option />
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
