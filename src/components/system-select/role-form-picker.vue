<script lang="ts" setup>
import type { RoleRespVO } from '@/api/system/role'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleRoleList } from '@/api/system/role'

const props = withDefaults(defineProps<{
  modelValue?: number | number[] | null
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
  type?: 'radio' | 'checkbox' // 选择类型；checkbox 绑定编号数组，不触发 change
}>(), {
  label: '角色',
  labelWidth: '220rpx',
  placeholder: '请选择角色',
  prop: '',
  disabled: false,
  clearable: false,
  type: 'radio',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  'change': [item: RoleRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<RoleRespVO[]>([])

/** 加载角色选项 */
async function loadOptions() {
  try {
    options.value = await getSimpleRoleList()
  } catch {
    options.value = []
  }
}

/** 打开前确保角色选项 */
function ensureOptions() {
  if (options.value.length === 0) {
    loadOptions()
  }
}

/** 更新角色编号 */
function handleUpdate(value?: number | number[]) {
  emit('update:modelValue', value)
  if (Array.isArray(value)) {
    return
  }
  emit('change', options.value.find(item => item.id === value))
}

/** 清空角色 */
function handleClear() {
  if (props.type === 'checkbox') {
    return
  }
  emit('change', undefined)
}

/** 格式化角色编号 */
function format(value?: number | number[] | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(loadOptions)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-form-picker
    ref="pickerRef"
    :model-value="modelValue ?? undefined"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :disabled="disabled"
    :clearable="clearable"
    :type="type"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    :before-open="ensureOptions"
    filterable
    @update:model-value="handleUpdate"
    @clear="handleClear"
  />
</template>
