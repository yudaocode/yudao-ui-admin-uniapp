<script lang="ts" setup>
import type { WmsWarehousePageReqVO } from '@/api/wms/md/warehouse'

import { computed, reactive, ref } from 'vue'

import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const emit = defineEmits<{
  search: [data: WmsWarehousePageReqVO]
  reset: []
}>()

const visible = ref(false) // 搜索弹窗显示状态
const formData = reactive<WmsWarehousePageReqVO>({
  name: undefined,
  code: undefined,
}) // 搜索表单数据

/** 生成搜索提示 */
const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.name) {
    conditions.push(`名称:${formData.name}`)
  }
  if (formData.code) {
    conditions.push(`编号:${formData.code}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索仓库'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', { ...formData })
}

/** 重置搜索条件 */
function handleReset() {
  formData.name = undefined
  formData.code = undefined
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
          仓库名称
        </view>
        <wd-input v-model="formData.name" placeholder="请输入仓库名称" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          仓库编号
        </view>
        <wd-input v-model="formData.code" placeholder="请输入仓库编号" clearable />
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
