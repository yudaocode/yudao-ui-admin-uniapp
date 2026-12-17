<script lang="ts" setup>
import type { AiWorkflowRespVO } from '@/api/ai1/workflow'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref, watch } from 'vue'

import { getWorkflowVersionGraph } from '@/api/ai1/workflow'

import TestForm from './test-form.vue'

const props = defineProps<{
  modelValue: boolean
  workflow?: Pick<AiWorkflowRespVO, 'id' | 'name' | 'code' | 'version'> // 正式运行的工作流
}>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const toast = useToast()
const visible = ref(false)
const versionGraph = ref<string>() // 线上版本的图，用于带出开始节点参数

/** 读取线上版本的图后打开运行弹层；还没有发布时提示 */
async function open() {
  const workflow = props.workflow
  if (!workflow) {
    emit('update:modelValue', false)
    return
  }
  try {
    const graph = await getWorkflowVersionGraph(workflow.id)
    if (!graph) {
      toast.warning('工作流还没有发布，请先发布版本')
      emit('update:modelValue', false)
      return
    }
    // 读取期间已关闭时不再打开
    if (props.modelValue) {
      versionGraph.value = graph
      visible.value = true
    }
  } catch {
    emit('update:modelValue', false)
  }
}

/** 运行弹层关闭时通知父组件 */
function handleVisibleChange(value: boolean) {
  visible.value = value
  if (!value) {
    emit('update:modelValue', false)
  }
}

/** 打开时读取线上版本 */
watch(() => props.modelValue, (value) => {
  if (value) {
    open()
  } else {
    visible.value = false
  }
}, { immediate: true })
</script>

<template>
  <!-- 正式运行：运行工作流的线上版本 -->
  <TestForm
    :model-value="visible"
    title="运行工作流"
    :workflow-id="workflow?.id"
    :version-graph="versionGraph"
    :version="workflow?.version"
    :name="workflow?.name"
    :code="workflow?.code"
    @update:model-value="handleVisibleChange"
  />
</template>
