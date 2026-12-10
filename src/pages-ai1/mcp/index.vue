<!-- 我的 MCP 列表页 -->
<script lang="ts" setup>
import type { AiMcpPageReqVO, AiMcpRespVO } from '@/api/ai1/mcp'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getMcpMyPage } from '@/api/ai1/mcp'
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
    const data = await getMcpMyPage({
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

/** 新增 MCP */
function handleAdd() {
  uni.navigateTo({ url: '/pages-ai1/mcp/form/index' })
}

/** 查看 MCP 详情 */
function handleDetail(item: AiMcpRespVO) {
  uni.navigateTo({ url: `/pages-ai1/mcp/detail/index?id=${item.id}` })
}

/** 打开 MCP 市场 */
function handleMarket() {
  uni.navigateTo({ url: '/pages-ai1/mcp/market/index' })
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
      title="MCP 配置"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 快捷操作：市场 -->
    <view class="flex shrink-0 px-24rpx pb-8rpx pt-16rpx">
      <wd-button class="flex-1" size="small" variant="plain" icon="store" @click="handleMarket">
        MCP 市场
      </wd-button>
    </view>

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
          @click="handleDetail(item)"
        >
          <view class="mb-12rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1">
              <view class="break-all text-32rpx text-[#333] font-semibold">
                {{ item.name || '-' }}
              </view>
              <view class="mt-8rpx text-24rpx text-[#999]">
                {{ getMcpTransportLabel(item.transport) }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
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
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['ai1:mcp:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleAdd"
    />
  </view>
</template>
