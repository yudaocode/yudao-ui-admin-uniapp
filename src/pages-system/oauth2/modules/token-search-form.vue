<script lang="ts" setup>
import type { OAuth2AccessTokenPageReqVO } from '@/api/system/oauth2/token'

import { computed, reactive, ref } from 'vue'

import { getDictLabel, getIntDictOptions } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const emit = defineEmits<{
  search: [data: OAuth2AccessTokenPageReqVO]
  reset: []
}>()

const visible = ref(false) // 搜索弹窗显示状态
const formData = reactive({
  userId: undefined as number | undefined,
  userType: -1,
  clientId: undefined as string | undefined,
}) // 搜索表单数据；单选组用 -1 表示「全部」，提交时转成 undefined

/** 生成搜索提示 */
const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.userId) {
    conditions.push(`用户编号:${formData.userId}`)
  }
  if (formData.userType !== -1) {
    conditions.push(`类型:${getDictLabel(DICT_TYPE.USER_TYPE, formData.userType)}`)
  }
  if (formData.clientId) {
    conditions.push(`应用:${formData.clientId}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索令牌'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    userId: formData.userId || undefined,
    userType: formData.userType === -1 ? undefined : formData.userType,
    clientId: formData.clientId || undefined,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.userId = undefined
  formData.userType = -1
  formData.clientId = undefined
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
          用户类型
        </view>
        <wd-radio-group v-model="formData.userType" type="button">
          <wd-radio :value="-1">
            全部
          </wd-radio>
          <wd-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.USER_TYPE)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </wd-radio>
        </wd-radio-group>
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          客户端编号
        </view>
        <wd-input
          v-model="formData.clientId"
          placeholder="请输入客户端编号"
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
