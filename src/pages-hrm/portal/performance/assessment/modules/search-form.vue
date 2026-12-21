<script lang="ts" setup>
import type { HrmPortalPerformanceTaskPageReqVO } from '@/api/hrm/portal/performance/assessment'

import { computed, reactive, ref } from 'vue'

import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const emit = defineEmits<{
  search: [data: Omit<HrmPortalPerformanceTaskPageReqVO, 'stageStatus'>] // 阶段处理状态由列表页签注入
  reset: []
}>()

const visible = ref(false) // 搜索弹窗显示状态
const formData = reactive({
  search: undefined as string | undefined,
}) // 搜索表单数据

const placeholder = computed(() => formData.search?.trim() ? `关键字:${formData.search.trim()}` : '搜索绩效任务')

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    search: formData.search?.trim() || undefined,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.search = undefined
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
          关键字
        </view>
        <wd-input
          v-model="formData.search"
          clearable
          placeholder="请输入姓名/工号/考核名称"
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
