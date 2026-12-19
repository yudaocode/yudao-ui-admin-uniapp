<!-- 商品评论列表页 -->
<script lang="ts" setup>
import type { ProductCommentPageReqVO, ProductCommentRespVO } from '@/api/mall/product/comment'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getCommentPage } from '@/api/mall/product/comment'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

useToast() // 页面级提供 toast，搜索弹层的提示与全局 wd-toast 共用
const { hasAccessByCodes } = useAccess()
const list = ref<ProductCommentRespVO[]>([])
const pagingRef = ref<ZPagingRef<ProductCommentRespVO>>()
const queryParams = ref<ProductCommentPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getCommentPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: ProductCommentPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增虚拟评论 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mall/product/comment/form/index' })
}

/** 查看商品评论详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/product/comment/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mall:product-comment:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:product-comment:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="商品评论"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无评论数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="mb-12rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-30rpx text-[#333] font-semibold">
              {{ item.userNickname || '匿名用户' }}
            </view>
            <wd-tag :type="item.visible ? 'success' : 'info'" plain>
              {{ item.visible ? '显示' : '隐藏' }}
            </wd-tag>
          </view>
          <view class="mb-12rpx text-28rpx text-[#666] leading-relaxed">
            {{ item.content }}
          </view>
          <view class="mb-8rpx flex flex-wrap items-center gap-x-24rpx gap-y-4rpx text-26rpx text-[#999]">
            <text>综合：{{ item.scores }}</text>
            <text>商品分：{{ item.descriptionScores }}</text>
            <text>服务分：{{ item.benefitScores }}</text>
            <text>{{ item.replyStatus ? '已回复' : '未回复' }}</text>
          </view>
          <view class="flex items-center text-26rpx text-[#999]">
            <text class="mr-8rpx shrink-0">商品：</text>
            <text class="truncate">{{ item.spuName }}</text>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增虚拟评论按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['product:comment:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
