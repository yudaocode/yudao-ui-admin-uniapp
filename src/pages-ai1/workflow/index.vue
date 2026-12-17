<!-- 我的工作流列表页 -->
<script lang="ts" setup>
import type { AiWorkflowPageReqVO, AiWorkflowRespVO } from '@/api/ai1/workflow'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getWorkflowMyPage } from '@/api/ai1/workflow'
import { useAccess } from '@/hooks/useAccess'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'
import { isWorkflowRunnable } from '@/pages-ai1/workflow/utils'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import VersionRunForm from './components/version-run-form.vue'
import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<AiWorkflowRespVO[]>([])
const pagingRef = ref<ZPagingRef<AiWorkflowRespVO>>()
const queryParams = ref<AiWorkflowPageReqVO>({})
const runVisible = ref(false)
const runWorkflow = ref<AiWorkflowRespVO>() // 正式运行的工作流

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getWorkflowMyPage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data?: AiWorkflowPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增或编辑工作流 */
function handleForm(id?: number) {
  uni.navigateTo({ url: `/pages-ai1/workflow/form/index${id ? `?id=${id}` : ''}` })
}

/** 查看工作流详情 */
function handleDetail(item: AiWorkflowRespVO) {
  uni.navigateTo({ url: `/pages-ai1/workflow/detail/index?id=${item.id}` })
}

/** 正式运行：运行线上版本 */
function handleRun(item: AiWorkflowRespVO) {
  runWorkflow.value = item
  runVisible.value = true
}

/** 打开工作流广场 */
function handleMarket() {
  uni.navigateTo({ url: '/pages-ai1/workflow/market/index' })
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:workflow:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:workflow:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="我的工作流"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 快捷操作：广场 -->
    <view class="flex shrink-0 px-24rpx pb-8rpx pt-16rpx">
      <wd-button class="flex-1" size="small" variant="plain" icon="store" @click="handleMarket">
        工作流广场
      </wd-button>
    </view>

    <!-- 工作流列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无工作流"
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
                {{ item.name }}
              </view>
              <view class="mt-8rpx break-all text-24rpx text-[#999]">
                {{ item.code }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view class="flex flex-wrap items-center gap-12rpx">
            <wd-tag v-if="item.version" type="success" variant="light">
              已发布 v{{ item.version }}
            </wd-tag>
            <wd-tag v-else variant="light">
              未发布
            </wd-tag>
            <wd-tag :type="item.publicStatus ? 'primary' : 'default'" variant="light">
              {{ item.publicStatus ? '已公开' : '未公开' }}
            </wd-tag>
            <text class="text-24rpx text-[#999]">节点 {{ item.nodeCount ?? 0 }} · 连线 {{ item.edgeCount ?? 0 }}</text>
          </view>
          <view v-if="item.remark" class="line-clamp-2 mt-12rpx break-all text-26rpx text-[#666]">
            {{ item.remark }}
          </view>
          <view class="mt-12rpx flex items-center justify-between gap-16rpx">
            <text class="text-22rpx text-[#999]">更新时间：{{ formatDateTime(item.updateTime) }}</text>
            <view class="flex shrink-0 gap-16rpx" @click.stop>
              <wd-button
                v-if="hasAccessByCodes(['ai1:workflow:test'])"
                size="small"
                type="primary"
                variant="plain"
                :disabled="!isWorkflowRunnable(item)"
                @click="handleRun(item)"
              >
                运行
              </wd-button>
              <wd-button v-if="hasAccessByCodes(['ai1:workflow:update'])" size="small" variant="plain" @click="handleForm(item.id)">
                设计
              </wd-button>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['ai1:workflow:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm()"
    />

    <!-- 正式运行 -->
    <VersionRunForm v-model="runVisible" :workflow="runWorkflow" />
  </view>
</template>
