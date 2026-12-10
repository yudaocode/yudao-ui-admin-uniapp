<!-- 知识库管理列表页 -->
<script lang="ts" setup>
import type { AiKnowledgePageReqVO, AiKnowledgeRespVO } from '@/api/ai1/knowledge/knowledge'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getKnowledgePage, updateKnowledgePublicStatus } from '@/api/ai1/knowledge/knowledge'
import { useAccess } from '@/hooks/useAccess'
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
const list = ref<AiKnowledgeRespVO[]>([])
const queryParams = ref<AiKnowledgePageReqVO>({})
const pagingRef = ref<ZPagingRef<AiKnowledgeRespVO>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getKnowledgePage({ ...queryParams.value, pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索列表 */
function handleQuery(data?: AiKnowledgePageReqVO) {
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

/** 查看：只读展示知识库配置 */
function handleDetail(item: AiKnowledgeRespVO) {
  uni.navigateTo({ url: `/pages-ai1/knowledge/detail/index?id=${item.id}&scene=manager` })
}

/** 公开 / 不公开 */
async function handlePublicStatus(item: AiKnowledgeRespVO) {
  const publicStatus = !item.publicStatus
  try {
    await dialog.confirm({ title: '提示', msg: `确认要将知识库【${item.name}】设为【${publicStatus ? '公开' : '不公开'}】吗？` })
  } catch {
    return
  }
  await updateKnowledgePublicStatus(item.id!, publicStatus)
  toast.success('操作成功')
  handleRefresh()
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:knowledge-manager:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:knowledge-manager:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="知识库管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 知识库列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无知识库"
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
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1">
              <view class="truncate text-32rpx text-[#333] font-semibold">
                {{ item.name || '-' }}
              </view>
              <view class="mt-8rpx text-24rpx text-[#999]">
                编号 {{ item.id }} · 创建者 {{ item.ownerName || `用户#${item.userId}` }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view class="line-clamp-2 break-all text-26rpx text-[#666]">
            {{ item.description || '-' }}
          </view>
          <view class="mt-8rpx truncate text-24rpx text-[#999]">
            向量化模型：{{ item.embeddingModel || '-' }}
          </view>
          <view class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#999]">
            引用 Agent：{{ item.agentNames?.length ? item.agentNames.join('、') : '-' }}
          </view>
          <view class="mt-16rpx flex items-center justify-between gap-16rpx">
            <view class="flex items-center gap-12rpx text-24rpx text-[#999]">
              <wd-tag :type="item.publicStatus ? 'success' : 'default'" variant="light">
                {{ item.publicStatus ? '已公开' : '未公开' }}
              </wd-tag>
              <text>{{ formatDateTime(item.createTime) || '-' }}</text>
            </view>
            <view @click.stop>
              <wd-button
                v-if="hasAccessByCodes(['ai1:knowledge:update'])"
                size="small"
                :type="item.publicStatus ? 'warning' : 'success'"
                variant="plain"
                @click="handlePublicStatus(item)"
              >
                {{ item.publicStatus ? '不公开' : '公开' }}
              </wd-button>
            </view>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
