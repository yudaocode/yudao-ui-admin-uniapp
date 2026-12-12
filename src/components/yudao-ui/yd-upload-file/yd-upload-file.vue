<template>
  <view class="w-full">
    <yd-upload
      :model-value="list"
      :media-type="mediaType"
      :accept="accept"
      :multiple="!isSingle"
      :max-number="maxNumber"
      :directory="directory"
      :disabled="disabled"
      :max-size="maxSize"
      @update:model-value="handleUpdate"
      @uploaded="handleUploaded"
      @success="emit('success', $event)"
      @fail="emit('fail', $event)"
      @remove="emit('remove', $event)"
    >
      <!-- 自定义占位：文件上传用加号 + 数量，替代默认的相机图标 -->
      <view class="yd-upload-file__trigger">
        <wd-icon name="plus" custom-class="yd-upload-file__icon" />
        <text class="yd-upload-file__num">{{ list.length }}/{{ maxNumber }}</text>
      </view>
    </yd-upload>
    <view v-if="isShowTip && tipText" class="mt-8rpx text-22rpx text-[#999]">
      <text>{{ tipText }}</text>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { UploadFileType } from '@wot-ui/ui/components/wd-upload/types'
import { computed } from 'vue'

// 文件上传：对外 v-model 兼容单文件 string 与多文件 string[]，对齐 PC 端 FileUpload
const props = withDefaults(defineProps<{
  modelValue?: string | string[] // 已上传文件的访问地址（单文件 string / 多文件 string[]）
  directory?: string // 上传目录
  mediaType?: UploadFileType // 选择器的媒体分类，默认 all（任意文件）
  accept?: string[] // 允许的类型：扩展名或 MIME，为空则不限制
  maxNumber?: number // 最大上传数量
  disabled?: boolean // 是否禁用
  maxSize?: number // 文件大小上限（MB），不传则不限制
  isShowTip?: boolean // 是否显示大小/格式提示
}>(), {
  modelValue: () => [],
  directory: '',
  mediaType: 'all',
  // maxSize 默认不限制；accept 默认不限制（移动端拿不到扩展名时易误拒）
  accept: () => [],
  maxNumber: 5,
  disabled: false,
  isShowTip: true,
})

const emit = defineEmits<{
  'update:modelValue': [value: string | string[]]
  'uploaded': [value: string, name?: string, size?: number]
  'success': [value: any]
  'fail': [value: any]
  'remove': [value: any]
}>()

// 提示文案：大小/格式限制（都为空时不展示）
const tipText = computed(() => {
  const parts: string[] = []
  if (props.maxSize) {
    parts.push(`大小不超过 ${props.maxSize}MB`)
  }
  if (props.accept.length) {
    parts.push(`格式为 ${props.accept.join('/')}`)
  }
  return parts.join('，')
})

// 单文件模式：maxNumber 为 1 或外部传入 string
const isSingle = computed(() => props.maxNumber === 1 || typeof props.modelValue === 'string')

// 归一化为数组，适配内核 yd-upload
const list = computed<string[]>(() => {
  if (Array.isArray(props.modelValue)) {
    return props.modelValue
  }
  return props.modelValue ? [props.modelValue] : []
})

/** 按对外类型回传（单文件 string / 多文件 string[]） */
function handleUpdate(urls: string[]) {
  if (isSingle.value) {
    emit('update:modelValue', urls[0] || '')
  } else {
    emit('update:modelValue', urls)
  }
}

/** 转发上传结果 */
function handleUploaded(url: string, name?: string, size?: number) {
  emit('uploaded', url, name, size)
}
</script>

<style lang="scss" scoped>
.yd-upload-file__trigger {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 160rpx;
  height: 160rpx;
  border: 1rpx dashed #dcdee0;
  border-radius: 12rpx;
  background: #f7f8fa;
}

.yd-upload-file__num {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #969799;
}

:deep(.yd-upload-file__icon) {
  font-size: 56rpx;
  color: #c8c9cc;
}
</style>
