<template>
  <yd-upload
    :model-value="modelValue"
    media-type="image"
    :accept="imageAccept"
    :multiple="true"
    :max-number="maxNumber"
    :directory="directory"
    :disabled="disabled"
    :max-size="maxSize"
    @update:model-value="handleUpdate"
    @uploaded="emit('uploaded', $event)"
    @success="emit('success', $event)"
    @fail="emit('fail', $event)"
    @remove="emit('remove', $event)"
  />
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { DEFAULT_IMAGE_EXTENSIONS } from '@/utils/uploadFile'

// 多图上传：对外 v-model 为访问地址数组（string[]），对齐 PC 端 ImagesUpload
const props = withDefaults(defineProps<{
  modelValue?: string[] // 已上传图片的访问地址数组
  directory?: string // 上传目录
  maxNumber?: number // 最大上传数量，非正数不限制
  disabled?: boolean // 是否禁用
  maxSize?: number // 图片大小上限（MB），等于上限放行；不传或非正数不限制
  accept?: string[] // 允许的图片类型：MIME（image/png）或扩展名（png），空数组按默认图片扩展名
}>(), {
  modelValue: () => [],
  directory: '',
  maxNumber: 5,
  disabled: false,
  // 与 PC 一致；小程序拿不到 MIME 时按临时路径扩展名推断（见 checkFileType）
  accept: () => ['image/jpeg', 'image/png', 'image/gif'],
})

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
  'uploaded': [value: string]
  'success': [value: any]
  'fail': [value: any]
  'remove': [value: any]
}>()

const imageAccept = computed(() => (props.accept.length > 0 ? props.accept : DEFAULT_IMAGE_EXTENSIONS)) // 空数组按默认图片扩展名

/** 转发地址数组更新 */
function handleUpdate(urls: string[]) {
  emit('update:modelValue', urls)
}
</script>
