<script lang="ts" setup>
import type { WorkflowRunConfirmField } from './run-node'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { confirmWorkflowRun, getWorkflowRunNode } from '@/api/ai1/workflow/run'
import { useAccess } from '@/hooks/useAccess'

const props = defineProps<{
  runId: number // 运行编号
  nodeKey: string // 等待确认的节点编号
  iterationIndex?: number // 循环轮次；循环外为 -1
  label: string // 节点名称
}>()

const emit = defineEmits<{
  submitted: [] // 提交成功，运行已继续
  stop: [] // 点击终止运行，由详情页确认后停止
}>()

const TEXT_MAX_LENGTH = 10000 // 文本字段的最大长度

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const loading = ref(false)
const loaded = ref(false) // 节点输入已加载成功：之前不能提交，包括没有表单字段的确认
const loadFailed = ref(false)
const submitting = ref(false)
const inputs = ref<Record<string, any>>() // 挂起时保存的输入：message 渲染后的提示、fields 表单字段、expireTime 截止时间（毫秒）
const values = ref<Record<string, any>>({}) // 字段名 → 填写的值
const now = ref(Date.now()) // 当前时间，每 30 秒刷新，用于剩余时间
let timer: ReturnType<typeof setInterval> | undefined
let unmounted = false

const fields = computed<WorkflowRunConfirmField[]>(() => Array.isArray(inputs.value?.fields) ? inputs.value.fields : [])
const expireTime = computed<number | undefined>(() => inputs.value?.expireTime)
const expired = computed(() => !!expireTime.value && expireTime.value <= now.value)
const remainingText = computed(() => {
  if (!expireTime.value) {
    return ''
  }
  const minutes = Math.floor((expireTime.value - now.value) / 60000)
  if (minutes < 0) {
    return '已超时，刷新后运行将失败'
  }
  const hours = Math.floor(minutes / 60)
  return `剩余 ${hours > 0 ? `${hours} 小时 ` : ''}${minutes % 60} 分钟`
}) // 剩余时间：x 小时 y 分钟；已超时时提示

/** 加载等待确认的节点输入，初始化表单值；加载成功前不能提交 */
async function load() {
  const { runId, nodeKey, iterationIndex } = props
  inputs.value = undefined
  values.value = {}
  loaded.value = false
  loadFailed.value = false
  loading.value = true
  try {
    const data = await getWorkflowRunNode(runId, nodeKey, iterationIndex)
    if (unmounted) {
      return
    }
    inputs.value = data.inputs || {}
    const initial: Record<string, any> = {}
    fields.value.forEach((field) => {
      initial[field.name] = field.type === 'boolean' ? undefined : ''
    })
    values.value = initial
    loaded.value = true
  } catch {
    loadFailed.value = true
  } finally {
    loading.value = false
  }
}

/** 构建提交的表单值：必填、数字在前端提示，类型、选项由后端按节点配置校验；返回空表示校验未通过 */
function buildValues() {
  const result: Record<string, any> = {}
  for (const field of fields.value) {
    const label = field.label || field.name
    const value = values.value[field.name]
    const empty = value === undefined || value === null || (typeof value === 'string' && value.trim() === '')
    if (empty) {
      if (field.required) {
        toast.warning(`${label}不能为空`)
        return undefined
      }
      result[field.name] = null
      continue
    }
    if (field.type === 'number') {
      const number = Number(value)
      if (!Number.isFinite(number)) {
        toast.warning(`${label}必须是数字`)
        return undefined
      }
      result[field.name] = number
      continue
    }
    result[field.name] = value
  }
  return result
}

/** 提交并继续 */
async function handleSubmit() {
  if (!loaded.value || expired.value) {
    return
  }
  const submitValues = buildValues()
  if (!submitValues) {
    return
  }
  submitting.value = true
  try {
    await confirmWorkflowRun({
      runId: props.runId,
      nodeKey: props.nodeKey,
      iterationIndex: props.iterationIndex,
      values: submitValues,
    })
    toast.success('已提交，运行继续')
    if (!unmounted) {
      emit('submitted')
    }
  } finally {
    submitting.value = false
  }
}

watch(() => [props.runId, props.nodeKey, props.iterationIndex], load, { immediate: true })

/** 初始化 */
onMounted(() => {
  timer = setInterval(() => (now.value = Date.now()), 30000)
})

/** 卸载 */
onBeforeUnmount(() => {
  unmounted = true
  if (timer) {
    clearInterval(timer)
    timer = undefined
  }
})
</script>

<template>
  <view class="rounded-12rpx bg-[#fffbe6] p-24rpx" style="border: 2rpx solid #ffe58f;">
    <view class="mb-16rpx flex items-center justify-between gap-16rpx">
      <view class="min-w-0 flex flex-1 items-center gap-8rpx">
        <wd-icon name="notification" size="32rpx" color="#faad14" />
        <text class="truncate text-28rpx text-[#222] font-semibold">等待确认：{{ label }}</text>
        <text v-if="iterationIndex !== undefined && iterationIndex >= 0" class="shrink-0 text-24rpx text-[#666]">
          （第 {{ iterationIndex + 1 }} 轮）
        </text>
      </view>
      <text v-if="remainingText" class="shrink-0 text-22rpx" :class="expired ? 'text-[#f5222d]' : 'text-[#faad14]'">
        {{ remainingText }}
      </text>
    </view>

    <view v-if="loading" class="py-24rpx text-center text-26rpx text-[#999]">
      加载中...
    </view>
    <view v-else-if="loadFailed" class="mb-16rpx flex items-center gap-16rpx rounded-8rpx bg-white px-20rpx py-16rpx">
      <text class="flex-1 text-24rpx text-[#f5222d]">确认内容加载失败，加载成功后才能提交</text>
      <wd-button size="small" variant="text" @click="load">
        重新加载
      </wd-button>
    </view>
    <template v-else>
      <view v-if="inputs?.message" class="mb-16rpx max-h-400rpx overflow-y-auto whitespace-pre-wrap break-all rounded-8rpx bg-white px-20rpx py-16rpx text-26rpx text-[#333]">
        {{ inputs.message }}
      </view>

      <!-- 确认表单 -->
      <view v-for="field in fields" :key="field.name" class="mb-16rpx">
        <view class="mb-8rpx text-26rpx text-[#333]">
          <text v-if="field.required" class="mr-4rpx text-[#f5222d]">*</text>
          {{ field.label || field.name }}
        </view>
        <view class="rounded-8rpx bg-white">
          <wd-textarea
            v-if="field.type === 'textarea'"
            v-model="values[field.name]"
            :maxlength="TEXT_MAX_LENGTH"
            :disabled="submitting"
            auto-height
            placeholder="请输入"
          />
          <wd-input
            v-else-if="field.type === 'number'"
            v-model="values[field.name]"
            :disabled="submitting"
            clearable
            placeholder="请输入数字"
          />
          <view v-else-if="field.type === 'boolean'" class="px-20rpx py-16rpx">
            <wd-radio-group v-model="values[field.name]" type="button" :disabled="submitting">
              <wd-radio :value="true">
                是
              </wd-radio>
              <wd-radio :value="false">
                否
              </wd-radio>
            </wd-radio-group>
          </view>
          <view v-else-if="field.type === 'select'" class="px-20rpx py-16rpx">
            <wd-radio-group v-model="values[field.name]" type="button" :disabled="submitting">
              <wd-radio v-for="option in field.options || []" :key="option" :value="option">
                {{ option }}
              </wd-radio>
            </wd-radio-group>
          </view>
          <wd-input
            v-else
            v-model="values[field.name]"
            :maxlength="TEXT_MAX_LENGTH"
            :disabled="submitting"
            clearable
            placeholder="请输入"
          />
        </view>
      </view>
    </template>

    <!-- 确认操作 -->
    <view class="mt-8rpx flex gap-16rpx">
      <view v-if="hasAccessByCodes(['ai1:workflow:test'])" class="flex-1">
        <wd-button block type="danger" variant="plain" :disabled="submitting" @click="emit('stop')">
          终止运行
        </wd-button>
      </view>
      <view v-if="hasAccessByCodes(['ai1:workflow:confirm'])" class="flex-1">
        <wd-button block type="primary" :loading="submitting" :disabled="!loaded || expired" @click="handleSubmit">
          提交并继续
        </wd-button>
      </view>
    </view>
    <view v-if="!hasAccessByCodes(['ai1:workflow:confirm'])" class="mt-12rpx text-22rpx text-[#999]">
      没有确认权限，请联系有权限的用户处理
    </view>
  </view>
</template>
