<!-- 会员标签列表页 -->
<script lang="ts" setup>
import type { MemberTagPageReqVO, MemberTagRespVO } from '@/api/member/tag'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getTagPage } from '@/api/member/tag'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<MemberTagRespVO[]>([])
const pagingRef = ref<ZPagingRef<MemberTagRespVO>>()
const queryParams = ref<MemberTagPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getTagPage({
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
function handleQuery(data?: MemberTagPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增会员标签 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-member/tag/form/index',
  })
}

/** 查看会员标签详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-member/tag/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('member:tag:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('member:tag:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="会员标签"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 标签列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无会员标签数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx text-32rpx text-[#333] font-semibold">
              {{ item.name }}
            </view>
            <view class="text-24rpx text-[#999]">
              创建时间：{{ formatDateTime(item.createTime) || '-' }}
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['member:tag:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
