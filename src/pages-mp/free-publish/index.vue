<!-- 已发布图文列表页 -->
<script lang="ts" setup>
import type { MpFreePublishItem } from '@/api/mp/free-publish'

import { ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteFreePublish, getFreePublishPage } from '@/api/mp/free-publish'
import MpAccountPicker from '@/components/mp-select/mp-account-picker.vue'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { openUrl } from '@/utils/url'

import NewsCard from '../components/news-card.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const accountId = ref<number>()
const list = ref<MpFreePublishItem[]>([])
const pagingRef = ref<ZPagingRef<MpFreePublishItem>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 获取图文列表 */
function getArticles(item: MpFreePublishItem) {
  return item.content?.newsItem || []
}

/** 公众号切换 */
function handleAccountChange(id: number) {
  accountId.value = id
  handleRefresh()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  if (!accountId.value) {
    pagingRef.value?.completeByTotal([], 0)
    return
  }
  try {
    const data = await getFreePublishPage({
      accountId: accountId.value,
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

/** 删除已发布的图文 */
async function handleDelete(item: MpFreePublishItem) {
  if (!accountId.value || !item.articleId) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '删除后用户将无法访问此页面，确定删除？',
    })
  } catch {
    return
  }
  // 发起删除
  await deleteFreePublish(accountId.value, item.articleId)
  toast.success('删除成功')
  handleRefresh()
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="公众号发表记录"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 公众号选择 -->
    <MpAccountPicker v-model="accountId" auto-select @change="handleAccountChange" />

    <!-- 发表列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无公众号发表记录"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.articleId"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
        >
          <NewsCard :articles="getArticles(item)" @article-click="article => openUrl(article.url)" />
          <view class="p-24rpx">
            <view class="mb-20rpx break-all text-24rpx text-[#999]">
              Article ID：{{ item.articleId }}
            </view>
            <wd-button
              v-if="hasAccessByCodes(['mp:free-publish:delete'])"
              size="small"
              type="danger"
              block
              @click="handleDelete(item)"
            >
              删除
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
