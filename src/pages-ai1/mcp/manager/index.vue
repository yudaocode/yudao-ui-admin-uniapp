<!-- MCP 管理列表页 -->
<script lang="ts" setup>
import type { AiMcpPageReqVO, AiMcpRespVO } from '@/api/ai1/mcp'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getMcpPage, updateMcpPublicStatus } from '@/api/ai1/mcp'
import { useAccess } from '@/hooks/useAccess'
import { formatMcpDisplayUrl, getMcpTransportLabel } from '@/pages-ai1/utils/format'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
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
const list = ref<AiMcpRespVO[]>([])
const queryParams = ref<AiMcpPageReqVO>({})
const pagingRef = ref<ZPagingRef<AiMcpRespVO>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getMcpPage({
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
function handleQuery(data?: AiMcpPageReqVO) {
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

/** 预览：只读查看摘要与工具，不测试连接 */
function handlePreview(item: AiMcpRespVO) {
  uni.navigateTo({ url: `/pages-ai1/mcp/detail/index?id=${item.id}&scene=manager` })
}

/** 公开 / 不公开 */
async function handlePublicStatus(item: AiMcpRespVO) {
  const publicStatus = !item.publicStatus
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认要将MCP【${item.name}】设为【${publicStatus ? '公开' : '不公开'}】吗？`,
    })
  } catch {
    return
  }
  await updateMcpPublicStatus(item.id!, publicStatus)
  toast.success('操作成功')
  handleRefresh()
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:mcp:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:mcp:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="MCP 管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- MCP 列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无 MCP"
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
        >
          <view class="mb-12rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1">
              <view class="break-all text-32rpx text-[#333] font-semibold">
                {{ item.name || '-' }}
              </view>
              <view class="mt-8rpx text-24rpx text-[#999]">
                {{ getMcpTransportLabel(item.transport) }} · 创建者：{{ item.userId ? `用户#${item.userId}` : '-' }}
              </view>
            </view>
            <view class="flex shrink-0 flex-col items-end gap-8rpx">
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
              <wd-tag :type="item.publicStatus ? 'success' : 'default'" variant="light">
                {{ item.publicStatus ? '已公开' : '未公开' }}
              </wd-tag>
            </view>
          </view>
          <view class="break-all text-24rpx text-[#666]">
            服务地址：{{ formatMcpDisplayUrl(item) }}
          </view>
          <view class="mt-8rpx text-24rpx text-[#666]">
            允许 / 已发现工具：{{ item.allowedTools?.length ?? 0 }} / {{ item.snapshotTools?.length ?? 0 }}
          </view>
          <view class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#999]">
            引用 Agent：{{ item.agentNames?.length ? item.agentNames.join('、') : '-' }}
          </view>
          <view v-if="item.description" class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#999]">
            {{ item.description }}
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            创建时间：{{ formatDateTime(item.createTime) || '-' }}
          </view>
          <!-- 操作：预览、公开 / 不公开 -->
          <view
            v-if="hasAccessByCodes(['ai1:mcp:query', 'ai1:mcp:public'])"
            class="mt-16rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx"
          >
            <wd-button v-if="hasAccessByCodes(['ai1:mcp:query'])" size="small" variant="plain" @click="handlePreview(item)">
              预览
            </wd-button>
            <wd-button
              v-if="hasAccessByCodes(['ai1:mcp:public'])"
              size="small"
              :type="item.publicStatus ? 'warning' : 'success'"
              @click="handlePublicStatus(item)"
            >
              {{ item.publicStatus ? '不公开' : '公开' }}
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
