<script lang="ts" setup>
import type { WmsItemCategoryRespVO } from '@/api/wms/md/item/category'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleItemCategoryList } from '@/api/wms/md/item/category'
import { parseId } from '@/utils/id'
import { buildStatusOptions } from '@/utils/format'
import { handleTree } from '@/utils/tree'

type ItemCategoryTreeItem = WmsItemCategoryRespVO & { children?: ItemCategoryTreeItem[], disabled?: boolean }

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

const toast = useToast()
const list = ref<ItemCategoryTreeItem[]>([])
const treeProps = {
  children: 'children',
  label: 'name',
  value: 'id',
}
const selectedValue = computed(() => props.modelValue ?? (props.showRoot ? 0 : undefined))
const options = computed<ItemCategoryTreeItem[]>(() => {
  const topCategories = buildTreeNodes(handleTree<ItemCategoryTreeItem>(list.value))
  return props.showRoot
    ? [{ id: 0, name: '顶级分类' } as ItemCategoryTreeItem, ...topCategories]
    : topCategories
})

/** 构建分类树节点 */
function buildTreeNodes(nodes: ItemCategoryTreeItem[]): ItemCategoryTreeItem[] {
  return nodes.map((node) => {
    const children = node.children ? buildTreeNodes(node.children) : undefined
    return {
      ...node,
      // 停用分类含可选下级时允许展开，选中时再拦截
      disabled: node.disabled && !children?.some(child => !child.disabled),
      children,
    }
  })
}

/** 更新商品分类编号 */
function handleUpdate(value?: number | string) {
  // 顶级编号 0 不是 parseId 的有效值，和清空一样按 showRoot 取值
  const categoryId = value ? parseId(value) as number : (props.showRoot ? 0 : undefined)
  const category = list.value.find(item => item.id === categoryId)
  if (category?.disabled) {
    toast.warning('该分类已停用，请重新选择')
    return
  }
  emit('update:modelValue', categoryId)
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
  list.value = buildStatusOptions(await getSimpleItemCategoryList())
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
