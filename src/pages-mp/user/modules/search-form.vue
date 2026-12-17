<script lang="ts" setup>
import type { MpUserPageReqVO } from '@/api/mp/user'

import { computed, reactive, ref } from 'vue'

import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const emit = defineEmits<{
  search: [data: Omit<MpUserPageReqVO, 'accountId'>]
  reset: []
}>()

const visible = ref(false)
const formData = reactive<Omit<MpUserPageReqVO, 'accountId'>>({
  openid: undefined,
  nickname: undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.openid) {
    conditions.push(`标识:${formData.openid}`)
  }
  if (formData.nickname) {
    conditions.push(`昵称:${formData.nickname}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索粉丝'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    openid: formData.openid || undefined,
    nickname: formData.nickname || undefined,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.openid = undefined
  formData.nickname = undefined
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
          用户标识
        </view>
        <wd-input v-model="formData.openid" placeholder="请输入用户标识" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          昵称
        </view>
        <wd-input v-model="formData.nickname" placeholder="请输入昵称" clearable />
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
