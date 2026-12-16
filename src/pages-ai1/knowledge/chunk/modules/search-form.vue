<script lang="ts" setup>
import type { AiKnowledgeChunkPageReqVO } from '@/api/ai1/knowledge/chunk'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, reactive, ref, watch } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'

const props = defineProps<{
  chunkId?: number // 初始分段编号：来自召回测试等页面，用于定位到该分段
}>()

const emit = defineEmits<{
  search: [data: Omit<AiKnowledgeChunkPageReqVO, 'documentId'>] // 文档编号由列表页注入
  reset: []
}>()

const toast = useToast()
const visible = ref(false)
const formData = reactive({
  id: undefined as number | string | undefined,
  content: undefined as string | undefined,
  status: undefined as number | undefined,
})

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
  const idText = String(formData.id ?? '').trim()
  const id = idText ? parseId(idText.replace(/^0+(?=\d)/, '')) : undefined // 去掉前导零，0 是合法编号
  if (idText && id === undefined) {
    toast.warning('请输入正确的分段编号')
    return
  }
  visible.value = false
  emit('search', {
    id,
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
