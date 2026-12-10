<!-- 公众号账号列表页 -->
<script lang="ts" setup>
import type { MpAccountPageReqVO, MpAccountRespVO } from '@/api/mp/account'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getAccountPage } from '@/api/mp/account'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<MpAccountRespVO[]>([])
const pagingRef = ref<ZPagingRef<MpAccountRespVO>>()
const queryParams = ref<MpAccountPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getAccountPage({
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
function handleQuery(data?: MpAccountPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增公众号账号 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mp/account/form/index' })
}

/** 查看公众号账号详情 */
function handleDetail(item: MpAccountRespVO) {
  uni.navigateTo({ url: `/pages-mp/account/detail/index?id=${item.id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mp:account:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mp:account:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="公众号账号"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 账号列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无公众号账号数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item)"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-center justify-between gap-16rpx">
              <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
              <wd-tag v-if="item.qrCodeUrl" type="success" plain>
                已生成二维码
              </wd-tag>
            </view>
            <view class="mb-12rpx flex text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">微信号：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.account || '-' }}</text>
            </view>
            <view class="mb-12rpx flex text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">AppID：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.appId || '-' }}</text>
            </view>
            <view class="break-all text-24rpx text-[#999]">
              服务器地址：http://服务端地址/admin-api/mp/open/{{ item.appId || '-' }}
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['mp:account:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
