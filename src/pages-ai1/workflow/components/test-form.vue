<template>
  <wd-popup v-model="visible" position="bottom" custom-style="max-height: 78vh; overflow: auto;" @close="handleClose">
    <view class="bg-white">
      <view class="border-b border-[#eee] p-28rpx text-32rpx font-semibold">
        {{ title }}
      </view>
      <view class="p-24rpx">
        <wd-cell-group border>
          <wd-cell title="流程" :value="name || '-'" />
          <wd-cell title="标识" :value="code || '-'" />
          <wd-cell title="输入参数">
            <wd-textarea
              v-model="input"
              placeholder="请输入 JSON 对象"
              :maxlength="4000"
              show-word-limit
              clearable
            />
          </wd-cell>
          <wd-cell title="执行结果">
            <view class="min-h-160rpx whitespace-pre-wrap break-all text-26rpx" :class="error ? 'text-[#f5222d]' : 'text-[#666]'">
              {{ error || result || '暂无结果' }}
            </view>
          </wd-cell>
        </wd-cell-group>
        <view v-if="graph" class="mt-12rpx text-22rpx text-[#999]">
          按当前编辑中的编排 JSON 运行，不会保存；开始节点的必填参数已自动带出
        </view>
        <view class="mt-24rpx">
          <wd-button block type="primary" :loading="testing" @click="handleTest">
            运行
          </wd-button>
        </view>
      </view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref, watch } from 'vue'
import { testWorkflow } from '@/api/ai1/workflow'
import { formatJson } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue: boolean
  title?: string // 弹窗标题
  workflowId?: number // 按保存的工作流运行
  graph?: string // 按编辑中的编排 JSON 运行；优先于 workflowId
  name?: string
  code?: string
}>(), {
  title: '测试工作流',
})
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

/** 开始节点的参数定义 */
interface StartNodeParameter {
  name: string
  dataType: string
  required?: boolean
  defaultValue?: string
}

const toast = useToast()
const visible = ref(false) // 弹窗显示状态
const testing = ref(false) // 运行状态
const input = ref('{}') // 输入参数
const result = ref('') // 执行结果
const error = ref('') // 执行失败原因

/** 解析开始节点的参数定义；编排不合法时返回空 */
function getStartNodeParameters(): StartNodeParameter[] {
  try {
    const graph = JSON.parse(props.graph || '{}')
    const startNode = graph?.nodes?.find((node: any) => node.type === 'startNode')
    return startNode?.data?.parameters || []
  } catch {
    return []
  }
}

/** 构建默认输入参数：编排模式下自动带出开始节点的必填参数 */
function buildDefaultInput() {
  if (!props.graph) {
    return '{}'
  }
  const params: Record<string, unknown> = {}
  for (const param of getStartNodeParameters()) {
    if (param.required) {
      params[param.name] = param.defaultValue ?? ''
    }
  }
  return formatJson(params)
}

/** 执行运行 */
async function handleTest() {
  if (!props.graph && !props.workflowId) {
    return
  }
  let params: Record<string, any>
  try {
    params = JSON.parse(input.value || '{}')
  } catch {
    toast.warning('输入参数不是有效的 JSON')
    return
  }
  if (!params || typeof params !== 'object' || Array.isArray(params)) {
    toast.warning('输入参数必须是 JSON 对象')
    return
  }
  testing.value = true
  result.value = ''
  error.value = ''
  try {
    const data = await testWorkflow(props.graph ? { graph: props.graph, params } : { id: props.workflowId, params })
    result.value = formatJson(data)
  } catch (err: any) {
    error.value = err?.msg || err?.message || '运行失败，请检查参数和网络连接'
  } finally {
    testing.value = false
  }
}

/** 关闭弹窗 */
function handleClose() {
  emit('update:modelValue', false)
}

/** 同步弹窗状态 */
watch(() => props.modelValue, (value) => {
  visible.value = value
  if (value) {
    input.value = buildDefaultInput()
    result.value = ''
    error.value = ''
  }
}, { immediate: true })
</script>
