<script lang="ts" setup>
import type { MesTmToolTypeRespVO } from '@/api/mes/tm/tool/type'

import { computed, onMounted, ref, watch } from 'vue'

import { getSimpleToolTypeList } from '@/api/mes/tm/tool/type'
import { parseId } from '@/utils/id'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '工具类型',
  placeholder: '请选择工具类型',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: MesTmToolTypeRespVO | undefined]
}>()

const options = ref<MesTmToolTypeRespVO[]>([])
const pickerValue = computed(() => props.modelValue)

/** 加载工具类型选项 */
async function loadOptions() {
  if (options.value.length > 0) {
    return
  }
  options.value = await getSimpleToolTypeList() || []
}

/** 更新工具类型编号 */
function handleUpdate(value?: number) {
  const toolTypeId = value
  emit('update:modelValue', toolTypeId)
  emit('change', options.value.find(item => item.id === toolTypeId))
}

/** 格式化工具类型编号 */
function format(id?: number | string) {
  const currentId = arguments.length > 0 ? id : props.modelValue
  if (currentId == null || currentId === '') {
    return ''
  }
  return options.value.find(item => item.id === parseId(currentId))?.name || String(currentId)
}

/** 有绑定值时加载选项，用于回显 */
watch(
  () => props.modelValue,
  (value) => {
    if (value != null) {
      loadOptions()
    }
  },
  { immediate: true },
)

/** 初始化 */
onMounted(loadOptions)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    :model-value="pickerValue"
    :label="label"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    all-option
    @update:model-value="handleUpdate"
  />
</template>
