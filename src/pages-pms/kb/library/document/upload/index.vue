<!-- 文档文件上传表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { PmsKnowledgeDocumentCreateReqVO } from '@/api/pms/kb/content/document'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'

import { createKnowledgeDocument } from '@/api/pms/kb/content/document'
import {
  PmsKnowledgeDocumentType,
  PmsKnowledgeRootId,
  PmsKnowledgeUploadFileSize,
  PmsKnowledgeUploadFileTypes,
} from '@/pages-pms/kb/utils/constants'
import { navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  libraryId?: number | any
  folderId?: number | any
  parentId?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const formLoading = ref(false)
const formData = ref<PmsKnowledgeDocumentCreateReqVO>({
  libraryId: parseId(props.libraryId) || 0,
  folderId: parseId(props.folderId) || PmsKnowledgeRootId,
  parentId: parseId(props.parentId) || PmsKnowledgeRootId,
  title: '',
  type: PmsKnowledgeDocumentType.FILE,
  content: '',
  fileType: undefined,
  fileSize: undefined,
})
const formSchema = createFormSchema({
  content: [{ required: true, message: '请上传文件' }],
  title: [{ required: true, message: '请输入文件名称' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 文件上传完成后，用文件地址填充名称、扩展名和大小 */
function handleFileUploaded(value: string, name?: string, size?: number) {
  if (!value) {
    return
  }
  const fileName = decodeURIComponent(name || value.split('?')[0].split('/').pop() || '')
  formData.value.fileType = fileName.includes('.') ? fileName.split('.').pop()?.toLowerCase() : undefined
  formData.value.fileSize = size
  if (!formData.value.title) {
    formData.value.title = fileName.replace(/\.[^.]+$/, '') || fileName
  }
}

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }

  formLoading.value = true
  try {
    await createKnowledgeDocument(formData.value)
    toast.success('上传成功')
    uni.$emit('pms:kb:content:reload')
    navigateBackPlus()
  } finally {
    formLoading.value = false
  }
}
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="上传文件"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单 -->
    <scroll-view scroll-y class="min-h-0 flex-1">
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="文件" title-width="220rpx" prop="content">
            <yd-upload-file
              v-model="formData.content"
              :max-number="1"
              :max-size="PmsKnowledgeUploadFileSize"
              :accept="[...PmsKnowledgeUploadFileTypes]"
              @uploaded="handleFileUploaded"
            />
          </wd-form-item>
          <wd-form-item title="文件名称" title-width="220rpx" prop="title">
            <wd-input
              v-model="formData.title"
              clearable
              placeholder="上传后自动填充，可修改"
              :maxlength="255"
            />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
      <view class="p-24rpx text-24rpx text-[#999]">
        支持格式：{{ PmsKnowledgeUploadFileTypes.join('/') }}，大小不超过 {{ PmsKnowledgeUploadFileSize }}MB
      </view>
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
