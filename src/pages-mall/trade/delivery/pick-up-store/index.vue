<!-- 自提门店列表页 -->
<script lang="ts" setup>
import type { DeliveryPickUpStorePageReqVO, DeliveryPickUpStoreRespVO } from '@/api/mall/trade/delivery/pick-up-store'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getDeliveryPickUpStorePage } from '@/api/mall/trade/delivery/pick-up-store'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<DeliveryPickUpStoreRespVO[]>([])
const pagingRef = ref<ZPagingRef<DeliveryPickUpStoreRespVO>>()
const queryParams = ref<DeliveryPickUpStorePageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getDeliveryPickUpStorePage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: DeliveryPickUpStorePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增自提门店 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mall/trade/delivery/pick-up-store/form/index' })
}

/** 查看自提门店详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/trade/delivery/pick-up-store/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mall:delivery-pick-up-store:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:delivery-pick-up-store:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="自提门店"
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
      empty-view-text="暂无自提门店数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.name || '-' }}
            </view>
            <dict-tag v-if="item.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>

          <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">联系电话：</text>
            <text>{{ item.phone || '-' }}</text>
          </view>
          <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">营业开始：</text>
            <text>{{ item.openingTime || '-' }}</text>
          </view>
          <view class="flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">营业结束：</text>
            <text>{{ item.closingTime || '-' }}</text>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['trade:delivery:pick-up-store:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
