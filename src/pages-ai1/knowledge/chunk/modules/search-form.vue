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
          分段编号
        </view>
        <wd-input v-model="formData.id" type="number" placeholder="请输入分段编号" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          分段内容
        </view>
        <wd-input v-model="formData.content" placeholder="请输入分段内容关键字" clearable />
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

<script lang="ts" setup>
import { computed, reactive, ref, watch } from 'vue'
import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const props = defineProps<{
  chunkId?: number // 初始分段编号：来自召回测试等页面，用于定位到该分段
}>()

const emit = defineEmits<{
  search: [data: Record<string, any>]
  reset: []
}>()

const visible = ref(false) // 搜索弹窗显示状态
const formData = reactive({
  id: undefined as number | string | undefined,
  content: undefined as string | undefined,
  status: undefined as number | undefined,
}) // 搜索表单数据

/** 同步初始分段编号 */
watch(() => props.chunkId, (value) => {
  formData.id = value
}, { immediate: true })

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.id !== undefined && formData.id !== '') {
    conditions.push(`编号:${formData.id}`)
  }
  if (formData.content) {
    conditions.push(`内容:${formData.content}`)
  }
  if (formData.status !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.COMMON_STATUS, formData.status)}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索分段'
})

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    id: formData.id !== undefined && formData.id !== '' ? Number(formData.id) : undefined,
    content: formData.content || undefined,
    status: formData.status,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.id = undefined
  formData.content = undefined
  formData.status = undefined
  visible.value = false
  emit('reset')
}
</script>
