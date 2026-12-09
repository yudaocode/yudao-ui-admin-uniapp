<script lang="ts" setup>
import type { SelectPickerInstance } from '@wot-ui/ui/components/wd-select-picker/types'
import type { PostSimpleRespVO } from '@/api/system/post'

import { computed, onMounted, ref, watch } from 'vue'

import { getSimplePostList } from '@/api/system/post'
import { isIdType, parseId } from '@/utils/id'

const props = defineProps<{
  modelValue?: number[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number[]]
}>()

const postList = ref<PostSimpleRespVO[]>([]) // 岗位精简列表
const selectedIds = ref<number[]>([]) // 已选岗位编号
const pickerRef = ref<SelectPickerInstance>() // 岗位选择器

/** 已选岗位的展示文本 */
const selectedLabel = computed(() => {
  if (selectedIds.value.length === 0) {
    return ''
  }
  return selectedIds.value
    .map(id => postList.value.find(post => post.id === id)?.name)
    .filter(Boolean)
    .join('、')
})

/** 同步外部绑定的岗位编号 */
watch(
  () => props.modelValue,
  (val) => {
    selectedIds.value = val || []
  },
  { immediate: true },
)

/** 加载岗位精简列表 */
async function loadPostList() {
  postList.value = await getSimplePostList()
}

/** 打开岗位选择器 */
function handleOpen() {
  pickerRef.value?.open()
}

/** 回填选中的岗位编号 */
function handleChange(value: Array<boolean | number | string>) {
  emit('update:modelValue', value.map(parseId).filter(isIdType))
}

/** 初始化 */
onMounted(loadPostList)
</script>

<template>
  <wd-form-item
    title="岗位"
    title-width="180rpx"
    is-link
    :value="selectedLabel"
    placeholder="请选择岗位"
    @click="handleOpen"
  />
  <wd-select-picker
    ref="pickerRef"
    v-model="selectedIds"
    title="请选择岗位"
    :columns="postList"
    value-key="id"
    label-key="name"
    type="checkbox"
    filterable
    @update:model-value="handleChange"
  />
</template>
