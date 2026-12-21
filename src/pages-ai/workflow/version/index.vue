<!-- 工作流版本列表页 -->
<script lang="ts" setup>
import type { AiWorkflowVersionRespVO } from '@/api/ai/workflow'

import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getWorkflowVersionList, restoreWorkflowVersion } from '@/api/ai/workflow'
import { useAccess } from '@/hooks/useAccess'
import { pickWorkflowResourceNames } from '@/pages-ai/workflow/utils'
import { navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import GraphEditor from '../components/graph-editor.vue'

const props = defineProps<{
  workflowId?: string // 工作流编号
  name?: string // 工作流名称
  onlineVersion?: string // 线上版本号
  restorable?: string // 1：可以恢复为草稿，只有所有者可以；控制台只读
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const loading = ref(false)
const restoring = ref(false)
const list = ref<AiWorkflowVersionRespVO[]>([]) // 版本列表，含发布时的图快照
const current = ref<AiWorkflowVersionRespVO>() // 正在预览的版本
const previewVisible = ref(false)

const title = computed(() => props.name ? `版本：${props.name}` : '版本')
const onlineVersion = computed(() => parseId(props.onlineVersion))
const canRestore = computed(() => props.restorable === '1' && hasAccessByCodes(['ai:workflow:update']))
const currentResourceNames = computed(() => pickWorkflowResourceNames(current.value)) // 预览版本引用资源的名称

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/workflow/index')
}

/** 加载版本列表：按版本号倒序 */
async function getList() {
  const workflowId = parseId(props.workflowId)
  if (!workflowId) {
    return
  }
  loading.value = true
  try {
    list.value = await getWorkflowVersionList(workflowId)
  } finally {
    loading.value = false
  }
}

/** 预览版本：使用发布时的画布快照 */
function handlePreview(item: AiWorkflowVersionRespVO) {
  current.value = item
  previewVisible.value = true
}

/** 恢复为草稿：用版本的图覆盖草稿，线上版本不变 */
async function handleRestore() {
  const item = current.value
  if (!item) {
    return
  }
  try {
    await dialog.confirm({
      title: '恢复为草稿',
      msg: `确认把 v${item.version} 恢复为草稿吗？当前草稿会被覆盖，线上版本不变，重新发布后才生效。`,
    })
  } catch {
    return
  }
  restoring.value = true
  try {
    await restoreWorkflowVersion(item.id)
    toast.success(`已把 v${item.version} 恢复为草稿`)
    previewVisible.value = false
    uni.$emit('ai1:workflow:restored', { workflowId: item.workflowId, version: item.version, graph: item.graph, resourceNames: pickWorkflowResourceNames(item) })
    uni.$emit('ai1:workflow:reload')
  } finally {
    restoring.value = false
  }
}

/** 初始化 */
onMounted(getList)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 版本列表 -->
    <view class="p-24rpx">
      <view v-if="!loading && list.length === 0" class="py-120rpx text-center text-26rpx text-[#999]">
        还没有发布过版本
      </view>
      <view
        v-for="item in list"
        :key="item.id"
        class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        @click="handlePreview(item)"
      >
        <view class="flex items-center gap-12rpx">
          <text class="text-32rpx text-[#333] font-semibold">v{{ item.version }}</text>
          <wd-tag v-if="item.version === onlineVersion" type="success" variant="light">
            线上版本
          </wd-tag>
        </view>
        <view v-if="item.remark" class="mt-12rpx whitespace-pre-wrap break-all text-26rpx text-[#666]">
          {{ item.remark }}
        </view>
        <view class="mt-12rpx text-22rpx text-[#999]">
          {{ item.creatorNickname || item.creator }} · {{ formatDateTime(item.createTime) }}
        </view>
      </view>
    </view>

    <!-- 版本快照 -->
    <wd-popup
      v-model="previewVisible"
      position="bottom"
      root-portal
      safe-area-inset-bottom
      custom-style="border-radius: 32rpx 32rpx 0 0; max-height: 86vh; overflow-y: auto;"
    >
      <view v-if="current" class="pb-32rpx pt-24rpx">
        <view class="mb-12rpx flex items-center justify-between gap-16rpx px-24rpx">
          <text class="min-w-0 flex-1 truncate text-32rpx text-[#222] font-semibold">
            v{{ current.version }} 画布快照
          </text>
          <wd-icon name="close" size="36rpx" color="#999" @click="previewVisible = false" />
        </view>
        <view v-if="current.remark" class="px-24rpx text-24rpx text-[#666]">
          {{ current.remark }}
        </view>
        <view class="mt-12rpx bg-[#f5f6f7]">
          <GraphEditor :model-value="current.graph" :resource-names="currentResourceNames" readonly />
        </view>
        <view v-if="canRestore" class="mt-24rpx px-24rpx">
          <wd-button block type="primary" :loading="restoring" @click="handleRestore">
            恢复为草稿
          </wd-button>
        </view>
      </view>
    </wd-popup>
  </view>
</template>
