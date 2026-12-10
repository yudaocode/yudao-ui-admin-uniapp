<!-- 长期记忆管理列表页 -->
<script lang="ts" setup>
import type { AiAgentMemoryPageReqVO, AiAgentMemoryRespVO } from '@/api/ai1/memory'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteMemory, deleteMemoryList, getMemoryPage } from '@/api/ai1/memory'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const list = ref<AiAgentMemoryRespVO[]>([])
const queryParams = ref<AiAgentMemoryPageReqVO>({})
const pagingRef = ref<ZPagingRef<AiAgentMemoryRespVO>>()
const selecting = ref(false) // 是否处于批量选择模式
const checkedIds = ref<number[]>([])
const deleting = ref(false) // 批量删除状态

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getMemoryPage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索列表 */
function handleQuery(data?: AiAgentMemoryPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 刷新列表：同时清空勾选 */
function handleRefresh() {
  checkedIds.value = []
  pagingRef.value?.reload()
}

/** 切换批量选择模式 */
function toggleSelecting() {
  if (!hasAccessByCodes(['ai1:memory:delete'])) {
    return
  }
  selecting.value = !selecting.value
  checkedIds.value = []
}

/** 勾选 / 取消勾选 */
function toggleChecked(id: number) {
  const index = checkedIds.value.indexOf(id)
  if (index >= 0) {
    checkedIds.value.splice(index, 1)
  } else {
    checkedIds.value.push(id)
  }
}

/** 点击卡片：选择模式下勾选，否则查看详情 */
function handleItemClick(item: AiAgentMemoryRespVO) {
  if (selecting.value) {
    toggleChecked(item.id)
    return
  }
  if (hasAccessByCodes(['ai1:memory:query'])) {
    handleDetail(item)
  }
}

/** 查看详情 */
function handleDetail(item: AiAgentMemoryRespVO) {
  uni.navigateTo({ url: `/pages-ai1/memory/manager/detail/index?id=${item.id}` })
}

/** 编辑记忆 */
function handleEdit(item: AiAgentMemoryRespVO) {
  uni.navigateTo({ url: `/pages-ai1/memory/manager/form/index?id=${item.id}` })
}

/** 删除记忆 */
async function handleDelete(item: AiAgentMemoryRespVO) {
  try {
    await dialog.confirm({
      title: '提示',
      msg: '删除后将根据历史对话重新生成该记忆，是否确认删除？',
    })
  } catch {
    return
  }
  await deleteMemory(item.id)
  toast.success('删除成功')
  handleRefresh()
}

/** 批量删除 */
async function handleDeleteBatch() {
  try {
    await dialog.confirm({
      title: '提示',
      msg: '删除后将根据历史对话重新生成所选记忆，是否确认删除？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteMemoryList(checkedIds.value)
    toast.success('删除成功')
    selecting.value = false
    handleRefresh()
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:memory:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:memory:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="记忆管理"
      :right-text="hasAccessByCodes(['ai1:memory:delete']) ? (selecting ? '取消' : '批量') : ''"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
      @click-right="toggleSelecting"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 记忆列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无长期记忆"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx flex items-start gap-16rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleItemClick(item)"
        >
          <view v-if="selecting" class="pt-4rpx">
            <wd-icon
              :name="checkedIds.includes(item.id) ? 'check-circle-fill' : 'check-circle'"
              size="40rpx"
              :color="checkedIds.includes(item.id) ? '#1677ff' : '#c0c4cc'"
            />
          </view>
          <view class="min-w-0 flex-1">
            <view class="flex items-center justify-between gap-16rpx">
              <view class="truncate text-30rpx text-[#333] font-semibold">
                {{ item.agentName || item.agentId }}
              </view>
              <text class="shrink-0 text-24rpx text-[#999]">#{{ item.id }}</text>
            </view>
            <view class="mt-8rpx text-26rpx text-[#666]">
              用户：{{ item.userNickname || item.userId }}
            </view>
            <view class="mt-8rpx text-24rpx text-[#999]">
              已归档消息编号：{{ item.lastMessageId ?? '-' }}
            </view>
            <view class="mt-8rpx text-24rpx text-[#999]">
              更新时间：{{ formatDateTime(item.updateTime) || '-' }}
            </view>
            <!-- 卡片操作 -->
            <view v-if="!selecting" class="mt-16rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx" @click.stop>
              <wd-button v-if="hasAccessByCodes(['ai1:memory:query'])" size="small" variant="plain" @click="handleDetail(item)">
                查看
              </wd-button>
              <wd-button v-if="hasAccessByCodes(['ai1:memory:update'])" size="small" variant="plain" @click="handleEdit(item)">
                编辑
              </wd-button>
              <wd-button v-if="hasAccessByCodes(['ai1:memory:delete'])" size="small" type="danger" variant="plain" @click="handleDelete(item)">
                删除
              </wd-button>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 批量删除 -->
    <view v-if="selecting" class="yd-detail-footer">
      <wd-button type="danger" block :disabled="checkedIds.length === 0" :loading="deleting" @click="handleDeleteBatch">
        批量删除（已选 {{ checkedIds.length }} 项）
      </wd-button>
    </view>
  </view>
</template>
