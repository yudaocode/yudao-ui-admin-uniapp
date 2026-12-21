<script lang="ts" setup>
import type { AiModelRespVO } from '@/api/ai/model/model'

import { onMounted, ref } from 'vue'

import { getSimpleModelList } from '@/api/ai/model/model'
import { AiModelTypeEnum } from '@/utils/constants'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
}>(), {
  label: '模型',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const list = ref<AiModelRespVO[]>([])

/** 更新模型编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 格式化模型名称：供搜索占位文案使用；不在列表中时返回空串 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return list.value.find(item => item.id === currentValue)?.name || ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleModelList(AiModelTypeEnum.CHAT).catch(() => [])
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- 模型搜索选择项：对话模型精简列表，加载失败按空列表处理 -->
  <yd-search-picker
    :model-value="modelValue"
    :label="label"
    :columns="list"
    label-key="name"
    value-key="id"
    all-option
    @update:model-value="handleUpdate"
  />
</template>
