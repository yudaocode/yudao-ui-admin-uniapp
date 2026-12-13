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
        <text class="yd-upload-file__num">{{ maxNumber > 0 ? `${list.length}/${maxNumber}` : list.length }}</text>
      </view>
    </yd-upload>
    <view v-if="showDescription && tipText" class="mt-8rpx text-22rpx text-[#999]">
      <text>{{ tipText }}</text>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { UploadFileType } from '@wot-ui/ui/components/wd-upload/types'
import { computed } from 'vue'

// 文件上传：v-model 与 PC 端 FileUpload 一致，maxNumber 为 1 时绑定单个地址，否则按绑定值形态回写地址数组或逗号分隔的字符串
const props = withDefaults(defineProps<{
  modelValue?: string | string[] // 已上传文件的访问地址：单个地址、地址数组或逗号分隔的字符串
  directory?: string // 上传目录
  mediaType?: UploadFileType // 选择器的媒体分类，默认 all（任意文件）
  accept?: string[] // 允许的类型：扩展名（pdf、.pdf）或 MIME（application/pdf），空数组不限制
  maxNumber?: number // 文件数量上限，默认 1（绑定单个地址）；多文件时显式传入，非正数不限制
  disabled?: boolean // 是否禁用
  maxSize?: number // 单个文件大小上限（MB），等于上限放行；不传或非正数不限制
  showDescription?: boolean // 是否显示大小/格式提示
}>(), {
  modelValue: () => [],
  directory: '',
  mediaType: 'all',
  // accept 默认与 PC 一致；maxSize 默认不限制（见 admin-uniapp 规范：业务明确要求时才传）
  accept: () => ['doc', 'xls', 'ppt', 'txt', 'pdf'],
  maxNumber: 1,
  disabled: false,
  showDescription: true,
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
  if (props.maxSize && props.maxSize > 0) {
    parts.push(`大小不超过 ${props.maxSize}MB`)
  }
  if (props.accept.length) {
    parts.push(`格式为 ${props.accept.join('/')}`)
  }
  return parts.join('，')
})

const isSingle = computed(() => props.maxNumber === 1)
const list = computed<string[]>(() => {
  if (Array.isArray(props.modelValue)) {
    return props.modelValue
  }
  return props.modelValue ? props.modelValue.split(',').filter(Boolean) : []
}) // 归一化为数组适配内核 yd-upload，字符串按逗号拆分

/** 回写地址：单文件为单个地址；多文件按绑定值形态回写数组或逗号分隔的字符串 */
function handleUpdate(urls: string[]) {
  if (isSingle.value) {
    emit('update:modelValue', urls[0] || '')
  } else if (typeof props.modelValue === 'string') {
    emit('update:modelValue', urls.join(','))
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
