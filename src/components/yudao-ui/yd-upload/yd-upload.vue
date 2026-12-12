<template>
  <view class="w-full">
    <wd-upload
      v-model:file-list="innerFileList"
      :upload-method="customUpload"
      :accept="mediaType"
      :multiple="multiple"
      :limit="maxNumber"
      :disabled="disabled"
      :max-size="maxSizeBytes"
      :before-upload="beforeUpload"
      :image-mode="imageMode"
      @change="handleChange"
      @oversize="handleOversize"
      @success="handleSuccess"
      @fail="handleFail"
      @remove="handleRemove"
    >
      <!-- 透传自定义占位（如文件上传用文件图标替代默认相机图标） -->
      <template v-if="$slots.default" #default>
        <slot />
      </template>
    </wd-upload>
  </view>
</template>

<script lang="ts" setup>
import type { ImageMode } from '@wot-ui/ui/components/wd-img/types'
import type { UploadBeforeUpload, UploadFile, UploadFileItem, UploadFileType, UploadMethod } from '@wot-ui/ui/components/wd-upload/types'
import { computed, ref, watch } from 'vue'
import { getFileNameFromUrl } from '@/utils/download'
import { checkFileType, uploadFileFromPath } from '@/utils/uploadFile'

const props = withDefaults(defineProps<{
  modelValue?: string[] // 已上传文件的访问地址数组
  directory?: string // 上传目录
  mediaType?: UploadFileType // 选择器的媒体分类：image 图片 / video 视频 / file 文件 / all 任意文件 等
  accept?: string[] // 允许的类型：扩展名（pdf、.pdf）或 MIME（application/pdf），为空则不限制
  multiple?: boolean // 是否多选
  maxNumber?: number // 最大上传数量
  disabled?: boolean // 是否禁用
  maxSize?: number // 单文件大小上限（MB），等于上限放行；不传则不限制
  imageMode?: ImageMode // 图片预览裁剪模式
}>(), {
  modelValue: () => [],
  directory: '',
  mediaType: 'image',
  accept: () => [],
  multiple: true,
  maxNumber: 5,
  disabled: false,
  imageMode: 'aspectFill',
})

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
  'uploaded': [value: string, name?: string, size?: number]
  'success': [value: any]
  'fail': [value: any]
  'remove': [value: any]
}>()

// 内部文件列表（含上传中/失败状态），由 wd-upload 双向维护；
// 避免上传过程中因外部 modelValue 回流而重置列表、打断仍在上传的文件
const innerFileList = ref<UploadFile[]>([])
const maxSizeBytes = computed(() => (props.maxSize && props.maxSize > 0 ? props.maxSize * 1024 * 1024 : Number.MAX_VALUE))

/** 解析单个文件的访问地址 */
function resolveUrl(item: UploadFileItem) {
  if (item.response) {
    try {
      const response = typeof item.response === 'string' ? JSON.parse(item.response) : item.response
      return response?.url || item.url
    } catch {
      return item.url
    }
  }
  return item.url
}

/** 取已上传成功的访问地址 */
function successUrls(list: UploadFile[]) {
  return list
    .filter(item => item.status === 'success')
    .map(item => resolveUrl(item as UploadFileItem))
    .filter(Boolean)
}

// 外部 modelValue → 内部列表：仅当地址集合不一致（外部 reset/回显）时重建，
// 内部上传成功回流时集合一致，跳过，从而不打断仍在上传中的文件
watch(
  () => props.modelValue,
  (val) => {
    const urls = val || []
    const current = successUrls(innerFileList.value)
    if (urls.length === current.length && urls.every((url, index) => url === current[index])) {
      return
    }
    innerFileList.value = urls.map(url => ({ url, name: getFileNameFromUrl(url) || '附件', status: 'success' }))
  },
  { immediate: true },
)

/** 上传前校验文件类型（accept 为空则不限制；小程序拿不到文件名时按临时路径的扩展名判断） */
const beforeUpload: UploadBeforeUpload = ({ files }) => {
  const matched = files.every(file => checkFileType({ name: file.name || file.path, type: file.type }, props.accept))
  if (!matched) {
    uni.showToast({ icon: 'none', title: `文件格式不正确，请上传 ${props.accept.join('/')} 格式` })
  }
  return matched
}

/** 自定义上传方法：复用 uploadFileFromPath，按 VITE_UPLOAD_TYPE 分流（server 后端上传 / client S3 直传） */
const customUpload: UploadMethod = (file, formData, options) => {
  return uploadFileFromPath(file.url, props.directory || undefined, undefined, file.name)
    .then((result) => {
      // 上传结果 { url } 存入 wd-upload 文件项的 response，由 resolveUrl 读取
      options.onSuccess(
        { data: JSON.stringify(result), statusCode: 200, errMsg: 'uploadFile:ok' } as UniApp.UploadFileSuccessCallbackResult,
        file,
        formData,
      )
    })
    .catch((error) => {
      const message = error?.message || '上传失败'
      uni.showToast({ icon: 'none', title: message })
      options.onError({ errMsg: message } as UniApp.GeneralCallbackResult, file, formData)
    })
}

/** 上传成功 / 删除时，同步访问地址数组 */
function handleChange({ fileList }: { fileList: UploadFileItem[] }) {
  emit('update:modelValue', successUrls(fileList))
}

/** 单个文件上传成功：抛出便捷的 url、文件名和大小（uploaded）并透传原始事件（success） */
function handleSuccess(event: { file: UploadFileItem }) {
  const url = resolveUrl(event.file)
  if (url) {
    emit('uploaded', url, event.file.name, (event.file as { size?: number }).size)
  }
  emit('success', event)
}

/** 透传上传失败事件（供 form-create 等场景的钩子使用） */
function handleFail(event: any) {
  emit('fail', event)
}

/** 透传移除事件（供 form-create 等场景的钩子使用） */
function handleRemove(event: any) {
  emit('remove', event)
}

/** 文件超出大小限制 */
function handleOversize() {
  uni.showToast({ icon: 'none', title: `文件大小不能超过 ${props.maxSize}MB` })
}
</script>
