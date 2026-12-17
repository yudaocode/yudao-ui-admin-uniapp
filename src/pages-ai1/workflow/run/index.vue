<!-- 工作流运行记录列表页 -->
<script lang="ts" setup>
import type { AiWorkflowRunPageReqVO, AiWorkflowRunRespVO } from '@/api/ai1/workflow/run'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { getWorkflowRunPage, stopWorkflowRun } from '@/api/ai1/workflow/run'
import { useAccess } from '@/hooks/useAccess'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'
import { getWorkflowRunTypeLabel } from '@/pages-ai1/workflow/utils'
import { navigateBackPlus } from '@/utils'
import { AiWorkflowRunStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime, formatMsDuration } from '@/utils/date'
import { parseId } from '@/utils/id'

import SearchForm from './modules/search-form.vue'

const props = defineProps<{
  workflowId?: string // 工作流编号
  name?: string // 工作流名称
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const dialog = useDialog()
const { hasAccessByCodes } = useAccess()
const list = ref<AiWorkflowRunRespVO[]>([])
const pagingRef = ref<ZPagingRef<AiWorkflowRunRespVO>>()
const queryParams = ref<Omit<AiWorkflowRunPageReqVO, 'workflowId'>>({})

const title = computed(() => props.name ? `运行记录：${props.name}` : '运行记录')

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/workflow/index')
}

/** 是否未结束：运行中、等待确认的运行可以停止 */
function isStoppable(run: AiWorkflowRunRespVO) {
  return run.status === AiWorkflowRunStatusEnum.RUNNING || run.status === AiWorkflowRunStatusEnum.WAITING
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getWorkflowRunPage({
      ...queryParams.value,
      workflowId: parseId(props.workflowId),
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索列表 */
function handleQuery(data?: Omit<AiWorkflowRunPageReqVO, 'workflowId'>) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 查看运行详情：运行图回放、节点明细、人工确认与停止 */
function handleDetail(item: AiWorkflowRunRespVO) {
  uni.navigateTo({ url: `/pages-ai1/workflow/run/detail/index?id=${item.id}` })
}

/** 停止运行：停止失败（例如已经结束）时也刷新，展示最新状态 */
async function handleStop(item: AiWorkflowRunRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: '确认停止本次运行？已发出的模型请求不会撤回。' })
  } catch {
    return
  }
  try {
    await stopWorkflowRun(item.id)
    toast.success('已停止')
  } catch {
  } finally {
    handleRefresh()
  }
}

/** 初始化：详情页停止、确认后通知刷新 */
onMounted(() => {
  uni.$on('ai1:workflow:run:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:workflow:run:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 运行记录列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无运行记录"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item)"
        >
          <view class="flex items-center justify-between gap-16rpx">
            <view class="min-w-0 flex flex-1 items-center gap-12rpx">
              <text class="text-30rpx text-[#333] font-semibold">#{{ item.id }}</text>
              <wd-tag :type="item.version ? 'success' : 'default'" variant="light">
                {{ getWorkflowRunTypeLabel(item.version) }}
              </wd-tag>
            </view>
            <dict-tag :type="DICT_TYPE.AI_WORKFLOW_RUN_STATUS" :value="item.status" />
          </view>
          <view v-if="!workflowId" class="mt-8rpx truncate text-24rpx text-[#666]">
            {{ item.workflowName || `#${item.workflowId}` }}
          </view>
          <view class="mt-12rpx flex items-center justify-between text-22rpx text-[#999]">
            <text>开始：{{ formatDateTime(item.startTime) }}</text>
            <text v-if="item.duration != null">耗时 {{ formatMsDuration(item.duration) }}</text>
          </view>
          <view v-if="item.errorMessage" class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#f5222d]">
            {{ item.errorMessage }}
          </view>
          <view v-if="isStoppable(item) && hasAccessByCodes(['ai1:workflow:test'])" class="mt-16rpx flex justify-end">
            <wd-button size="small" type="danger" variant="plain" @click.stop="handleStop(item)">
              停止
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
