<script lang="ts" setup>
import type { AiWorkflowValidateRespVO } from '@/api/ai1/workflow'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref, watch } from 'vue'

import { getWorkflow, publishWorkflow, validateWorkflow } from '@/api/ai1/workflow'
import { WORKFLOW_PUBLISH_REMARK_MAX_LENGTH } from '@/pages-ai1/workflow/utils'

const props = defineProps<{
  modelValue: boolean
  workflowId?: number // 发布的工作流，发布的是已保存的草稿
}>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'success': [version: number] // 发布成功，参数为新的版本号
}>()

const ERROR_DISPLAY_LIMIT = 5 // 最多展示的校验错误条数

const toast = useToast()
const visible = ref(false)
const validating = ref(false) // 草稿校验中
const submitting = ref(false)
const workflowName = ref('')
const nextVersion = ref(1) // 即将发布的版本号
const errors = ref<AiWorkflowValidateRespVO['errors']>([]) // 草稿的校验错误
const unchanged = ref(false) // 草稿与线上版本一致：不能重复发布
const remark = ref('') // 发布说明

/** 读取已保存的草稿并完整校验 */
async function loadDraft() {
  if (!props.workflowId) {
    return
  }
  workflowName.value = ''
  errors.value = []
  unchanged.value = false
  remark.value = ''
  validating.value = true
  try {
    const workflow = await getWorkflow(props.workflowId)
    workflowName.value = workflow.name
    nextVersion.value = (workflow.version || 0) + 1
    unchanged.value = !!workflow.version && workflow.draftChanged === false
    const result = await validateWorkflow({ graph: workflow.graph || '' })
    errors.value = result.errors || []
  } catch {
    // 读取失败时请求层已提示，关闭弹层
    visible.value = false
  } finally {
    validating.value = false
  }
}

/** 发布 */
async function handleSubmit() {
  if (!props.workflowId || validating.value || errors.value.length > 0 || unchanged.value) {
    return
  }
  if (!remark.value.trim()) {
    toast.warning('发布说明不能为空')
    return
  }
  if (remark.value.length > WORKFLOW_PUBLISH_REMARK_MAX_LENGTH) {
    toast.warning(`发布说明不能超过 ${WORKFLOW_PUBLISH_REMARK_MAX_LENGTH} 个字符`)
    return
  }
  submitting.value = true
  try {
    const version = await publishWorkflow({ id: props.workflowId, remark: remark.value })
    toast.success(`已发布为 v${version}`)
    visible.value = false
    emit('success', version)
  } finally {
    submitting.value = false
  }
}

/** 同步弹层状态：打开时读取并校验草稿 */
watch(() => props.modelValue, (value) => {
  visible.value = value
  if (value) {
    loadDraft()
  }
}, { immediate: true })

/** 弹层关闭时通知父组件 */
watch(visible, (value) => {
  if (!value) {
    emit('update:modelValue', false)
  }
})
</script>

<template>
  <!-- 发布：完整校验已保存的草稿，填写发布说明后保存为新版本 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    custom-style="border-radius: 32rpx 32rpx 0 0; max-height: 86vh; overflow-y: auto;"
  >
    <view class="px-24rpx pb-32rpx pt-24rpx">
      <view class="mb-20rpx flex items-center justify-between gap-16rpx">
        <text class="min-w-0 flex-1 truncate text-32rpx text-[#222] font-semibold">
          发布{{ workflowName ? `：${workflowName}` : '' }}
        </text>
        <wd-icon name="close" size="36rpx" color="#999" @click="visible = false" />
      </view>

      <view v-if="validating" class="py-48rpx text-center text-26rpx text-[#999]">
        正在校验草稿…
      </view>
      <template v-else>
        <!-- 校验结果 -->
        <view v-if="errors.length > 0" class="rounded-12rpx bg-[#fff1f0] p-20rpx text-24rpx text-[#f5222d] leading-36rpx">
          <view class="font-semibold">
            草稿有 {{ errors.length }} 处问题，修改并保存后才能发布：
          </view>
          <view v-for="(item, index) in errors.slice(0, ERROR_DISPLAY_LIMIT)" :key="index" class="mt-8rpx break-all">
            {{ index + 1 }}. {{ item.nodeId ? `[${item.nodeId}] ` : '' }}{{ item.message }}
          </view>
          <view v-if="errors.length > ERROR_DISPLAY_LIMIT" class="mt-8rpx">
            其余 {{ errors.length - ERROR_DISPLAY_LIMIT }} 处请在设计页点「校验」查看
          </view>
        </view>
        <view v-else-if="unchanged" class="rounded-12rpx bg-[#fffbe6] p-20rpx text-24rpx text-[#ad6800] leading-36rpx">
          草稿与线上版本 v{{ nextVersion - 1 }} 一致，修改并保存后再发布
        </view>
        <view v-else class="rounded-12rpx bg-[#f6ffed] p-20rpx text-24rpx text-[#389e0d] leading-36rpx">
          草稿校验通过，将发布为 v{{ nextVersion }}
        </view>

        <!-- 发布说明 -->
        <view class="mt-24rpx overflow-hidden rounded-12rpx">
          <wd-cell-group border>
            <wd-form-item title="发布说明" title-width="170rpx" required>
              <wd-textarea
                v-model="remark"
                placeholder="请输入这个版本的变更说明"
                :maxlength="WORKFLOW_PUBLISH_REMARK_MAX_LENGTH"
                show-word-limit
                auto-height
              />
            </wd-form-item>
          </wd-cell-group>
        </view>
        <view class="mt-12rpx px-8rpx text-22rpx text-[#999] leading-34rpx">
          发布后 Agent、定时任务、API 调用将使用新版本，草稿调试不受影响；版本发布后不可修改。
        </view>
      </template>

      <view class="mt-28rpx">
        <wd-button
          block
          type="primary"
          :loading="submitting"
          :disabled="validating || errors.length > 0 || unchanged"
          @click="handleSubmit"
        >
          发布
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>
