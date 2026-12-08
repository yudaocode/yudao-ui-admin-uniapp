<template>
  <!-- 我的长期记忆 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    :close-on-click-modal="!editing?.saving && !editing?.clearing"
    custom-style="border-radius: 24rpx 24rpx 0 0;"
    @close="handleClose"
  >
    <view class="bg-white px-28rpx pb-[calc(24rpx+env(safe-area-inset-bottom))] pt-24rpx">
      <view class="mb-16rpx flex items-center justify-between">
        <text class="text-31rpx text-[#333] font-semibold">长期记忆</text>
        <wd-icon
          name="close"
          size="36rpx"
          :color="editing?.saving || editing?.clearing ? '#ccc' : '#666'"
          @click="handleClose"
        />
      </view>
      <view class="mb-16rpx rounded-12rpx bg-[#e6f4ff] px-20rpx py-16rpx text-24rpx text-[#1677ff] leading-38rpx">
        长期记忆由历史对话定期归档生成，对话时会作为背景信息提供给 Agent。你可以修改或清空。
      </view>
      <view v-if="!editing || editing.loading" class="py-80rpx text-center">
        <wd-loading />
      </view>
      <view v-else-if="editing.error" class="py-80rpx text-center">
        <view class="text-26rpx text-[#999]">
          长期记忆加载失败，请稍后重试
        </view>
        <wd-button class="mt-24rpx" size="small" variant="plain" @click="handleRetry">
          重试
        </wd-button>
      </view>
      <template v-else>
        <view class="rounded-12rpx bg-[#f7f8fa] p-8rpx">
          <wd-textarea
            v-model="editing.content"
            :maxlength="MEMORY_MAX_LENGTH"
            :disabled="busy"
            show-word-limit
            placeholder="暂无长期记忆，可直接填写，例如：## 用户画像&#10;- 后端工程师"
            custom-style="--wot-textarea-inner-min-height: 480rpx;"
          />
        </view>
        <view v-if="editing.memory?.updateTime" class="mt-12rpx text-22rpx text-[#999]">
          最近更新：{{ formatDateTime(editing.memory.updateTime) }}
        </view>
      </template>
      <view class="mt-24rpx flex gap-24rpx">
        <wd-button
          class="flex-1"
          type="danger"
          variant="plain"
          :loading="Boolean(editing?.clearing)"
          :disabled="!canOperate || !editing?.memory"
          @click="handleClear"
        >
          清空
        </wd-button>
        <wd-button
          class="flex-1"
          type="primary"
          :loading="Boolean(editing?.saving)"
          :disabled="!canOperate"
          @click="handleSave"
        >
          保存
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import type { AiAgentMemoryRespVO } from '@/api/ai1/memory'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, reactive, ref } from 'vue'
import { clearMemoryMy, getMemoryMy, updateMemoryMy } from '@/api/ai1/memory'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

interface MemoryEditSession {
  agentId: number // 当前弹窗绑定的真实 Agent 编号
  loaded: boolean // 是否已完成当前 Agent 的读取
  loading: boolean // 读取中
  error: boolean // 读取失败
  saving: boolean // 保存中
  clearing: boolean // 清空中
  memory?: AiAgentMemoryRespVO // 已加载的长期记忆
  content: string // 编辑中的正文
}

const props = defineProps<{
  agentId?: number // Agent 编号
}>()

const MEMORY_MAX_LENGTH = 2000 // 记忆正文长度上限，与后端 @Size 一致

const toast = useToast()
const dialog = useDialog()
const visible = ref(false) // 是否显示
const editing = ref<MemoryEditSession>() // 当前打开周期绑定的编辑上下文
const busy = computed(() => Boolean(editing.value && (editing.value.loading || editing.value.saving || editing.value.clearing))) // 当前弹窗是否有进行中请求
const canOperate = computed(() => Boolean(editing.value && editing.value.loaded && !editing.value.error && !busy.value)) // 仅已成功读取且空闲时允许保存或清空

/** 打开弹窗：捕获本次 Agent 编号并清空旧可写状态 */
async function open(targetAgentId?: number) {
  const agentId = parseId(targetAgentId ?? props.agentId)
  if (!agentId || (visible.value && busy.value)) {
    return
  }
  const session = reactive<MemoryEditSession>({
    agentId,
    loaded: false,
    loading: false,
    error: false,
    saving: false,
    clearing: false,
    memory: undefined,
    content: '',
  })
  editing.value = session
  visible.value = true
  await fetchMemory(session)
}

/** 关闭弹窗：写入期间禁止关闭，关闭后解绑编辑上下文防止迟到响应污染下次打开 */
function handleClose() {
  if (editing.value?.saving || editing.value?.clearing) {
    return
  }
  visible.value = false
  editing.value = undefined
}

/** 读取指定编辑上下文的长期记忆 */
async function fetchMemory(session: MemoryEditSession) {
  session.loading = true
  session.error = false
  try {
    const res = (await getMemoryMy(session.agentId)) || undefined
    if (editing.value !== session || !visible.value) {
      return
    }
    session.memory = res
    session.content = res?.content || ''
    session.loaded = true
  } catch {
    if (editing.value !== session || !visible.value) {
      return
    }
    session.memory = undefined
    session.content = ''
    session.loaded = false
    session.error = true
  } finally {
    session.loading = false
  }
}

/** 失败后重试读取当前绑定的 Agent 记忆 */
async function handleRetry() {
  const session = editing.value
  if (!session || busy.value) {
    return
  }
  await fetchMemory(session)
}

/** 保存：只针对当前已完成读取的 Agent 提交 */
async function handleSave() {
  const session = editing.value
  if (!session || !visible.value || !canOperate.value) {
    return
  }
  if (!session.content.trim()) {
    toast.warning('记忆正文不能为空；如需删除，请使用“清空”')
    return
  }
  if (session.content.trim().length > MEMORY_MAX_LENGTH) {
    toast.warning(`记忆正文不能超过 ${MEMORY_MAX_LENGTH} 个字符，请精简后再保存`)
    return
  }
  session.saving = true
  try {
    await updateMemoryMy({ agentId: session.agentId, content: session.content })
    if (editing.value !== session || !visible.value) {
      return
    }
    toast.success('保存成功')
    await fetchMemory(session)
  } finally {
    session.saving = false
  }
}

/** 清空：确认前后均锁定同一已读 Agent，不重读外部 props */
async function handleClear() {
  const session = editing.value
  if (!session || !visible.value || !canOperate.value || !session.memory) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '清空后，已有对话不会再被归档为记忆，确认清空？' })
  } catch {
    return
  }
  if (editing.value !== session || !visible.value || !canOperate.value || !session.memory) {
    return
  }
  session.clearing = true
  try {
    await clearMemoryMy(session.agentId)
    if (editing.value !== session || !visible.value) {
      return
    }
    toast.success('已清空')
    await fetchMemory(session)
  } finally {
    session.clearing = false
  }
}

defineExpose({ open })
</script>
