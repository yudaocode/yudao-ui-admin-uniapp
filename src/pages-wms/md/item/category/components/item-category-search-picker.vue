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
  disabled?: boolean
}>(), {
  label: '商品分类',
  labelWidth: '180rpx',
  placeholder: '请选择商品分类',
  disabled: false,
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
const options = computed(() => handleTree<ItemCategoryTreeItem>(list.value)) // 商品分类树形选项

/** 更新商品分类编号 */
function handleUpdate(value?: number | string) {
  emit('update:modelValue', value == null ? undefined : parseId(value))
}

/** 格式化商品分类编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return currentValue == null ? '' : list.value.find(item => item.id === currentValue)?.name || String(currentValue)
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
    :model-value="modelValue"
    :data="options"
    :props="treeProps"
    :label="label"
    :label-width="labelWidth"
    :placeholder="placeholder"
    :disabled="disabled"
    check-strictly
    @update:model-value="handleUpdate"
  />
</template>
