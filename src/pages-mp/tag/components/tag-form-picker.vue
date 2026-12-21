<!-- 公众号粉丝标签选择：按公众号加载标签列表 + 多选回填 -->
<script lang="ts" setup>
import type { SelectPickerInstance } from '@wot-ui/ui/components/wd-select-picker/types'
import type { MpTagSimpleRespVO } from '@/api/mp/tag'

import { computed, ref, watch } from 'vue'

import { getSimpleTagList } from '@/api/mp/tag'
import { isIdType, parseId } from '@/utils/id'

const props = withDefaults(defineProps<{
  modelValue?: number[] // 选中的公众号平台标签编号（tagId）
  accountId?: number // 公众号账号编号，未传时不加载标签
  options?: MpTagSimpleRespVO[] // 父级已加载的同账号标签，传入（含空数组）时不再请求
  label?: string // 字段标题
  titleWidth?: string // 标题宽度
  placeholder?: string // 未选择占位
}>(), {
  label: '标签',
  titleWidth: '220rpx',
  placeholder: '请选择标签',
})

const emit = defineEmits<{ 'update:modelValue': [value: number[]] }>()

const pickerRef = ref<SelectPickerInstance>()
const loadedTagList = ref<MpTagSimpleRespVO[]>([])
const tagList = computed(() => props.options ?? loadedTagList.value)

const selectedLabel = computed(() => format(props.modelValue))

/** 格式化标签编号 */
function format(value?: number[] | null) {
  const tagIds = arguments.length > 0 ? value : props.modelValue
  return (tagIds ?? [])
    .map(id => tagList.value.find(tag => tag.tagId === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 选择变化：归一为数字编号回传 */
function handleChange(value: Array<boolean | number | string>) {
  emit('update:modelValue', value.map(parseId).filter(isIdType))
}

/** 打开标签选择器 */
function handleOpen() {
  pickerRef.value?.open()
}

/** 加载标签列表（失败时保留已选编号） */
async function loadTagList() {
  loadedTagList.value = []
  if (props.options || !props.accountId) {
    return
  }
  try {
    loadedTagList.value = await getSimpleTagList(props.accountId)
  } catch {
    loadedTagList.value = []
  }
}

/** 公众号变化时清除旧账号的已选标签，并重新加载标签 */
watch(
  () => props.accountId,
  (accountId, oldAccountId) => {
    if (oldAccountId && accountId !== oldAccountId && props.modelValue?.length) {
      emit('update:modelValue', [])
    }
    loadTagList()
  },
  { immediate: true },
)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <view>
    <wd-form-item
      :title="label"
      :title-width="titleWidth"
      is-link
      :value="selectedLabel"
      :placeholder="placeholder"
      @click="handleOpen"
    />
    <wd-select-picker
      ref="pickerRef"
      :model-value="modelValue || []"
      :title="placeholder"
      :columns="tagList"
      value-key="tagId"
      label-key="name"
      type="checkbox"
      filterable
      @update:model-value="handleChange"
    />
  </view>
</template>
