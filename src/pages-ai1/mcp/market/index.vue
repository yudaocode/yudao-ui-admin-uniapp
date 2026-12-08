<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="MCP 市场"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <view class="shrink-0">
      <wd-search
        v-model="keyword"
        placeholder="搜索 MCP 名称"
        hide-cancel
        @search="handleQuery"
        @clear="handleQuery"
      />
    </view>

    <!-- MCP 卡片列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="12"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无公开 MCP"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <!-- Tool 只展示数量，完整列表经「查看 Tool」弹窗 -->
        <MarketCard
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx block"
          :title="item.name"
          :description="item.description"
          icon="link"
          @click="handleDetail(item)"
        >
          <template #meta>
            <wd-tag variant="light">
              {{ getMcpTransportLabel(item.transport) }}
            </wd-tag>
            <text>{{ item.snapshotTools?.length ?? 0 }} 个 Tool</text>
          </template>
          <template #actions>
            <wd-button size="small" type="primary" variant="plain" icon="eye" @click="handleDetail(item)">
              查看 Tool
            </wd-button>
          </template>
        </MarketCard>
      </view>
    </z-paging>

    <!-- Tool 详情弹窗 -->
    <wd-popup
      v-model="detailVisible"
      position="bottom"
      root-portal
      safe-area-inset-bottom
      custom-style="max-height: 80vh; border-radius: 32rpx 32rpx 0 0;"
    >
      <view class="px-24rpx pb-28rpx pt-24rpx">
        <view class="mb-20rpx flex items-center justify-between gap-16rpx">
          <text class="min-w-0 flex-1 truncate text-32rpx text-[#222] font-semibold">
            {{ detail?.name || 'MCP Tool' }}
          </text>
          <wd-icon name="close" size="36rpx" color="#999" @click="detailVisible = false" />
        </view>
        <scroll-view scroll-y class="max-h-[64vh]">
          <McpToolList :tools="detail?.snapshotTools" />
        </scroll-view>
      </view>
    </wd-popup>
  </view>
</template>

<script lang="ts" setup>
import type { AiMcpRespVO } from '@/api/ai1/mcp'
import { ref } from 'vue'
import { getMcpMarketPage } from '@/api/ai1/mcp'
import MarketCard from '@/pages-ai1/components/market-card.vue'
import { getMcpTransportLabel } from '@/pages-ai1/utils/format'
import { navigateBackPlus } from '@/utils'
import McpToolList from '../components/mcp-tool-list.vue'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<AiMcpRespVO[]>([]) // 列表数据
const keyword = ref('') // MCP 名称关键字
const pagingRef = ref<any>() // 分页组件引用
const detailVisible = ref(false) // Tool 详情弹窗显示状态
const detail = ref<AiMcpRespVO>() // 查看 Tool 的 MCP

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/mcp/index')
}

/** 查询 MCP 市场列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getMcpMarketPage({
      name: keyword.value || undefined,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  pagingRef.value?.reload()
}

/** 查看 Tool */
function handleDetail(item: AiMcpRespVO) {
  detail.value = item
  detailVisible.value = true
}
</script>
