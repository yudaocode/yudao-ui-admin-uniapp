<script lang="ts" setup>
import type { DocumentImportForm } from './types'

import { reactive, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { KnowledgeMaxFileSize, KnowledgeSupportedFileTypes } from '@/pages-ai/utils'
import { KnowledgeDocumentSourceEnum } from '@/utils/constants'

const emit = defineEmits<{
  next: []
}>()

const formData = defineModel<DocumentImportForm>({ required: true })
const toast = useToast()
const allowedExtensions = KnowledgeSupportedFileTypes.map(ext => ext.toLowerCase()) // 小写的扩展名列表
const sourceType = ref(KnowledgeDocumentSourceEnum.UPLOAD)
const uploadUrls = ref<string[]>(formData.value.list
  .filter(file => file.source === KnowledgeDocumentSourceEnum.UPLOAD)
  .map(file => file.url))
const urlForm = reactive({ url: '', name: '' }) // 远程链接表单

/** 上传组件中删除文件时，同步移除导入列表 */
watch(uploadUrls, (urls) => {
  formData.value.list = formData.value.list.filter(file => file.source !== KnowledgeDocumentSourceEnum.UPLOAD || urls.includes(file.url))
})

/** 文件上传成功：原文件字节数随文档保存 */
function handleUploaded(url: string, name?: string, size?: number) {
  formData.value.list.push({
    name: name || url.split('/').pop() || '未命名文档',
    url,
    source: KnowledgeDocumentSourceEnum.UPLOAD,
    fileSize: size,
  })
}

/** 添加远程链接 */
function handleUrlAdd() {
  if (!urlForm.url) {
    toast.warning('请输入文档链接')
    return
  }
  if (!/^https?:\/\//i.test(urlForm.url)) {
    toast.warning('链接需以 http:// 或 https:// 开头')
    return
  }
  if (!urlForm.name) {
    toast.warning('请输入文档名称')
    return
  }
  formData.value.list.push({ name: urlForm.name, url: urlForm.url, source: KnowledgeDocumentSourceEnum.URL })
  urlForm.url = ''
  urlForm.name = ''
}

/** 从列表中移除文件 */
function handleFileRemove(index: number) {
  const [file] = formData.value.list.splice(index, 1)
  if (file?.source === KnowledgeDocumentSourceEnum.UPLOAD) {
    uploadUrls.value = uploadUrls.value.filter(url => url !== file.url)
  }
}

/** 下一步 */
function handleNextStep() {
  if (!formData.value.list.length) {
    toast.warning('请添加至少一个文件')
    return
  }
  emit('next')
}
</script>

<template>
  <view class="p-24rpx">
    <!-- 来源 -->
    <view class="mb-24rpx flex justify-center">
      <wd-radio-group v-model="sourceType" type="button">
        <wd-radio :value="KnowledgeDocumentSourceEnum.UPLOAD">
          本地文件
        </wd-radio>
        <wd-radio :value="KnowledgeDocumentSourceEnum.URL">
          远程链接
        </wd-radio>
      </wd-radio-group>
    </view>

    <!-- 本地文件 -->
    <view v-show="sourceType === KnowledgeDocumentSourceEnum.UPLOAD" class="rounded-12rpx bg-white p-24rpx shadow-sm">
      <yd-upload-file
        v-model="uploadUrls"
        media-type="file"
        :max-number="20"
        :max-size="KnowledgeMaxFileSize"
        :accept="allowedExtensions"
        :show-description="false"
        @uploaded="handleUploaded"
      />
      <view class="mt-16rpx text-22rpx text-[#999] leading-36rpx">
        已支持 {{ KnowledgeSupportedFileTypes.join('、') }}，每个文件不超过 {{ KnowledgeMaxFileSize }} MB。
      </view>
    </view>

    <!-- 远程链接 -->
    <view v-show="sourceType === KnowledgeDocumentSourceEnum.URL">
      <wd-cell-group border>
        <wd-cell title="文档链接" title-width="180rpx">
          <wd-input v-model="urlForm.url" :maxlength="1024" clearable placeholder="http(s) 文档链接，后端下载后解析" />
        </wd-cell>
        <wd-cell title="显示名称" title-width="180rpx">
          <wd-input v-model="urlForm.name" :maxlength="255" clearable placeholder="请输入文档名称（含扩展名）" />
        </wd-cell>
      </wd-cell-group>
      <view class="mt-20rpx">
        <wd-button block variant="plain" @click="handleUrlAdd">
          添加到导入列表
        </wd-button>
      </view>
    </view>

    <!-- 导入列表 -->
    <view v-if="formData.list.length" class="mt-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
      <view
        v-for="(file, index) in formData.list"
        :key="`${file.url}-${index}`"
        class="mb-16rpx flex items-center gap-12rpx border-l-6rpx border-l-[#1677ff] border-l-solid pl-16rpx last:mb-0"
      >
        <text class="min-w-0 flex-1 break-all text-26rpx text-[#333]">{{ file.name }}</text>
        <wd-tag type="default" variant="light">
          {{ file.source === KnowledgeDocumentSourceEnum.URL ? '远程链接' : '本地文件' }}
        </wd-tag>
        <view class="px-8rpx" @click="handleFileRemove(index)">
          <wd-icon name="delete" size="36rpx" color="#f5222d" />
        </view>
      </view>
    </view>

    <!-- 下一步 -->
    <view class="mt-32rpx">
      <wd-button block type="primary" :disabled="!formData.list.length" @click="handleNextStep">
        下一步
      </wd-button>
    </view>
  </view>
</template>
