<template>
  <yd-upload
    :model-value="modelValue"
    media-type="image"
    :accept="accept"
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
// 多图上传：对外 v-model 为访问地址数组（string[]），对齐 PC 端 ImagesUpload
const props = withDefaults(defineProps<{
  modelValue?: string[] // 已上传图片的访问地址数组
  directory?: string // 上传目录
  maxNumber?: number // 最大上传数量
  disabled?: boolean // 是否禁用
  maxSize?: number // 图片大小上限（MB），不传则不限制
  accept?: string[] // 允许的图片类型：扩展名或 MIME，为空则不限制
}>(), {
  modelValue: () => [],
  directory: '',
  maxNumber: 5,
  disabled: false,
  // 默认不限制：移动端 chooseImage 已限定图片，且拿不到可靠 MIME；如需限制传扩展名如 ['png', 'jpg', 'jpeg']
  accept: () => [],
})

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
  'uploaded': [value: string]
  'success': [value: any]
  'fail': [value: any]
  'remove': [value: any]
}>()

/** 转发地址数组更新 */
function handleUpdate(urls: string[]) {
  emit('update:modelValue', urls)
}
</script>
