<script lang="ts" setup>
import type { DeptSimpleRespVO } from '@/api/system/dept'

import { computed, onMounted, ref } from 'vue'

import { getSimpleDeptList } from '@/api/system/dept'
import { isIdType, parseId } from '@/utils/id'
import { handleTree } from '@/utils/tree'

interface DeptOption {
  id?: number
  name: string
  children?: DeptOption[]
}

const props = withDefaults(defineProps<{
  modelValue?: number | number[]
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  multiple?: boolean
  showRoot?: boolean
}>(), {
  label: '上级部门',
  labelWidth: '180rpx',
  placeholder: '请选择部门',
  prop: '',
  disabled: false,
  multiple: false,
  showRoot: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  'change': [value: number | undefined]
}>()

const deptList = ref<DeptSimpleRespVO[]>([])
const treeProps = {
  children: 'children',
  label: 'name',
  value: 'id',
}
const deptOptions = computed<DeptOption[]>(() => {
  const departments = handleTree<DeptOption>(deptList.value)
  if (props.showRoot && (deptList.value.length === 0 || deptList.value.some(dept => dept.parentId === 0))) {
    return [{ id: 0, name: '顶级部门' }, ...departments]
  }
  return departments
})
let loadingPromise: Promise<void> | undefined // 部门列表加载请求

/** 同步部门编号，多选时为编号数组 */
function handleUpdate(value: number | string | (number | string)[] | undefined) {
  emit('update:modelValue', Array.isArray(value) ? value.map(item => parseId(item)).filter(isIdType) : parseId(value))
}

/** 部门变更，仅单选触发 */
function handleChange(value: number | string | (number | string)[] | undefined) {
  if (Array.isArray(value)) {
    return
  }
  emit('change', parseId(value))
}

/** 加载部门选项 */
async function loadDeptList() {
  if (!loadingPromise) {
    loadingPromise = getSimpleDeptList()
      .then((list) => {
        deptList.value = list
      })
      .finally(() => {
        loadingPromise = undefined
      })
  }
  await loadingPromise
}

/** 获取首个部门编号 */
async function getFirstDeptId() {
  await loadDeptList()
  return findFirstDeptId(deptOptions.value)
}

/** 查找首个部门编号 */
function findFirstDeptId(departments: DeptOption[]): number | undefined {
  for (const department of departments) {
    if (department.id != null) {
      return department.id
    }
    const deptId = findFirstDeptId(department.children || [])
    if (deptId != null) {
      return deptId
    }
  }
  return undefined
}

/** 格式化部门编号 */
function format(value?: number | number[] | null): string {
  const deptId = arguments.length > 0 ? value : props.modelValue
  if (deptId == null) {
    return ''
  }
  if (Array.isArray(deptId)) {
    return deptId.map(item => format(item)).join('、')
  }
  if (props.showRoot && deptId === 0) {
    return '顶级部门'
  }
  return deptList.value.find(dept => dept.id === deptId)?.name || String(deptId)
}

/** 初始化 */
onMounted(loadDeptList)

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, getFirstDeptId })
</script>

<template>
  <yd-tree-select
    :model-value="modelValue"
    :data="deptOptions"
    :props="treeProps"
    :label="label"
    :label-width="labelWidth"
    :prop="prop || undefined"
    :placeholder="placeholder"
    :disabled="disabled"
    :multiple="multiple"
    :filterable="multiple"
    check-strictly
    @update:model-value="handleUpdate"
    @change="handleChange"
  />
</template>
