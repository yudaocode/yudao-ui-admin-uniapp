<!-- 知识库分段新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiKnowledgeChunkRespVO, AiKnowledgeChunkSaveReqVO } from '@/api/ai/knowledge/chunk'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createKnowledgeChunk, getKnowledgeChunk, updateKnowledgeChunk } from '@/api/ai/knowledge/chunk'
import { getKnowledgeDocument } from '@/api/ai/knowledge/document'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: number | any
  documentId?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}分段`)
const formLoading = ref(false)
const formData = ref<Partial<AiKnowledgeChunkSaveReqVO & Pick<AiKnowledgeChunkRespVO, 'documentName' | 'source' | 'tokens'>>>({
  id: undefined,
  documentId: undefined,
  content: '',
})
const formSchema = createFormSchema({
  content: [{ required: true, message: '分段内容不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus(`/pages-ai/knowledge/chunk/index${props.documentId ? `?documentId=${props.documentId}` : ''}`)
}

/** 加载详情 */
async function getDetail() {
  // 新增时，预填来自 query 的文档编号，并加载文档名称展示
  if (props.id == null) {
    const documentId = props.documentId ? parseId(props.documentId) : undefined
    formData.value.documentId = documentId
    if (documentId) {
      const document = await getKnowledgeDocument(documentId)
      formData.value.documentName = document.name
    }
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getKnowledgeChunk(id)
    if (!data) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    formData.value = data
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  // 新增时必须携带文档编号
  if (!formData.value.documentId) {
    toast.warning('缺少所属文档编号')
    return
  }
  formLoading.value = true
  try {
    const data = {
      id: formData.value.id,
      documentId: formData.value.documentId,
      content: formData.value.content!,
    }
    if (formData.value.id) {
      await updateKnowledgeChunk(data)
      toast.success('修改成功')
    } else {
      await createKnowledgeChunk(data)
      toast.success('新增成功')
    }
    uni.$emit('ai:knowledge-chunk:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单区域 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-cell title="所属文档" :value="formData.documentName || (formData.documentId ? `文档#${formData.documentId}` : '')" />
          <template v-if="props.id">
            <wd-cell title="来源">
              <dict-tag :type="DICT_TYPE.AI_KNOWLEDGE_CHUNK_SOURCE" :value="formData.source" />
            </wd-cell>
            <wd-cell title="Token 数" :value="formData.tokens" />
          </template>
          <wd-form-item title="分段内容" title-width="200rpx" prop="content">
            <wd-textarea
              v-model="formData.content"
              placeholder="请输入分段内容"
              :maxlength="-1"
              auto-height
              clearable
            />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
    </view>

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <wd-button
        type="primary"
        block
        :loading="formLoading"
        @click="handleSubmit"
      >
        保存
      </wd-button>
    </view>
  </view>
</template>
