<script lang="ts" setup>
import type { OperateLogPageReqVO } from '@/api/system/operate-log'

import { computed, reactive, ref } from 'vue'

import UserSearchPicker from '@/components/system-select/user-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { formatDate, formatDateRange } from '@/utils/date'

const emit = defineEmits<{
  search: [data: OperateLogPageReqVO]
  reset: []
}>()

const visible = ref(false) // 搜索弹窗显示状态
const userPickerRef = ref<InstanceType<typeof UserSearchPicker>>() // 操作人选择器引用，用于回显昵称
const formData = reactive({
  userId: undefined as number | undefined,
  type: undefined as string | undefined,
  subType: undefined as string | undefined,
  action: undefined as string | undefined,
  createTime: [undefined, undefined] as [number | undefined, number | undefined],
  bizId: undefined as number | undefined,
}) // 搜索表单数据

/** 生成搜索提示 */
const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.userId !== undefined) {
    const nickname = userPickerRef.value?.format(formData.userId)
    conditions.push(`操作人:${nickname || formData.userId}`)
  }
  if (formData.type) {
    conditions.push(`操作模块:${formData.type}`)
  }
  if (formData.subType) {
    conditions.push(`操作名:${formData.subType}`)
  }
  if (formData.action) {
    conditions.push(`操作内容:${formData.action}`)
  }
  if (formData.createTime?.[0] && formData.createTime?.[1]) {
    conditions.push(`操作时间:${formatDate(formData.createTime[0])}~${formatDate(formData.createTime[1])}`)
  }
  if (formData.bizId !== undefined) {
    conditions.push(`业务编号:${formData.bizId}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索操作日志'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    ...formData,
    createTime: formatDateRange(formData.createTime),
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.userId = undefined
  formData.type = undefined
  formData.subType = undefined
  formData.action = undefined
  formData.createTime = [undefined, undefined]
  formData.bizId = undefined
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
      <UserSearchPicker
        ref="userPickerRef"
        v-model="formData.userId"
        label="操作人"
        placeholder="请选择操作人员"
      />
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          操作模块
        </view>
        <wd-input
          v-model="formData.type"
          placeholder="请输入操作模块"
          clearable
        />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          操作名
        </view>
        <wd-input
          v-model="formData.subType"
          placeholder="请输入操作名"
          clearable
        />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          操作内容
        </view>
        <wd-input
          v-model="formData.action"
          placeholder="请输入操作内容"
          clearable
        />
      </view>
      <yd-search-date-range v-model="formData.createTime" label="操作时间" />
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          业务编号
        </view>
        <wd-input
          v-model="formData.bizId"
          placeholder="请输入业务编号"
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
