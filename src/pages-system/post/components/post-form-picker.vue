<script lang="ts" setup>
import type { SelectPickerInstance } from '@wot-ui/ui/components/wd-select-picker/types'
import type { PostSimpleRespVO } from '@/api/system/post'

import { computed, onMounted, ref, watch } from 'vue'

import { getSimplePostList } from '@/api/system/post'
import { isIdType, parseId } from '@/utils/id'
import { buildStatusOptions } from '@/utils/format'

const props = defineProps<{
  modelValue?: number[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number[]]
}>()

const postList = ref<PostSimpleRespVO[]>([])
const selectedIds = ref<number[]>([]) // 已选岗位编号
const pickerRef = ref<SelectPickerInstance>()

const selectedLabel = computed(() => format(selectedIds.value))

watch(
  () => props.modelValue,
  (val) => {
    selectedIds.value = val || []
  },
  { immediate: true },
)

/** 加载岗位精简列表 */
async function loadPostList() {
  postList.value = buildStatusOptions(await getSimplePostList())
}

/** 打开岗位选择器 */
function handleOpen() {
  pickerRef.value?.open()
}

/** 回填选中的岗位编号 */
function handleChange(value: Array<boolean | number | string>) {
  emit('update:modelValue', value.map(parseId).filter(isIdType))
}

/** 格式化岗位编号 */
function format(value?: number[] | null) {
  const postIds = arguments.length > 0 ? value : props.modelValue
  return (postIds ?? [])
    .map(id => postList.value.find(post => post.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(loadPostList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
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
