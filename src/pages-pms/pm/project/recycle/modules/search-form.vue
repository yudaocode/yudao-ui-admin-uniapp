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
          项目名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入项目名称" clearable />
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

<script lang="ts" setup>
import type { PmsProjectPageReqVO } from '@/api/pms/pm/project'
import { computed, reactive, ref } from 'vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const props = withDefaults(defineProps<{
  placeholderText?: string // 默认搜索提示
}>(), {
  placeholderText: '搜索项目名称',
})

const emit = defineEmits<{
  search: [data: PmsProjectPageReqVO]
  reset: []
}>()

const visible = ref(false) // 搜索弹窗显示状态
const formData = reactive({
  name: undefined as string | undefined,
}) // 搜索表单数据

const placeholder = computed(() => formData.name ? `项目名称:${formData.name}` : props.placeholderText) // 搜索条件 placeholder

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', { name: formData.name || undefined })
}

/** 重置按钮操作 */
function handleReset() {
  formData.name = undefined
  visible.value = false
  emit('reset')
}
</script>
