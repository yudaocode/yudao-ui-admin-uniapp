<script lang="ts" setup>
import type { WmsItemCategoryRespVO } from '@/api/wms/md/item/category'

import { computed, onMounted, ref } from 'vue'

import { getSimpleItemCategoryList } from '@/api/wms/md/item/category'
import { parseId } from '@/utils/id'
import { handleTree } from '@/utils/tree'

type ItemCategoryTreeItem = WmsItemCategoryRespVO & { children?: ItemCategoryTreeItem[] }

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  showRoot?: boolean
}>(), {
  label: '商品分类',
  labelWidth: '180rpx',
  placeholder: '请选择商品分类',
  prop: '',
  disabled: false,
  showRoot: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const list = ref<ItemCategoryTreeItem[]>([])
const treeProps = {
  children: 'children',
  label: 'name',
  value: 'id',
}
const selectedValue = computed(() => props.modelValue ?? (props.showRoot ? 0 : undefined))
const options = computed<ItemCategoryTreeItem[]>(() => {
  const topCategories = handleTree<ItemCategoryTreeItem>(list.value)
  return props.showRoot
    ? [{ id: 0, name: '顶级分类' } as ItemCategoryTreeItem, ...topCategories]
    : topCategories
})

/** 更新商品分类编号 */
function handleUpdate(value?: number | string) {
  emit('update:modelValue', value == null ? (props.showRoot ? 0 : undefined) : parseId(value) as number)
}

/** 格式化商品分类编号 */
function format(value?: number | null) {
  const categoryId = arguments.length > 0 ? value : selectedValue.value
  if (categoryId == null) {
    return ''
  }
  if (props.showRoot && categoryId === 0) {
    return '顶级分类'
  }
  return list.value.find(item => item.id === categoryId)?.name || String(categoryId)
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleItemCategoryList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-tree-select
    :model-value="selectedValue"
    :data="options"
    :props="treeProps"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :placeholder="placeholder"
    :disabled="disabled"
    check-strictly
    @update:model-value="handleUpdate"
  />
</template>
