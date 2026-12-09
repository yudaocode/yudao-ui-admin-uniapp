<!-- 移库单列表页 -->
<script lang="ts" setup>
import type { WmsMovementOrderPageReqVO, WmsMovementOrderRespVO } from '@/api/wms/order/movement'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getMovementOrderPage } from '@/api/wms/order/movement'
import { useAccess } from '@/hooks/useAccess'
import { formatPrice, formatQuantity } from '@/pages-wms/utils/format'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<WmsMovementOrderRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<WmsMovementOrderRespVO>>() // 分页组件引用
const queryParams = ref<WmsMovementOrderPageReqVO>({}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getMovementOrderPage({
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
function handleQuery(data?: WmsMovementOrderPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增移库单 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-wms/order/movement/form/index',
  })
}

/** 查看移库单详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-wms/order/movement/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('wms:movement-order:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('wms:movement-order:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="移库单"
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
      empty-view-text="暂无移库单数据"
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
            <view class="mb-16rpx flex items-center justify-between">
              <view class="text-32rpx text-[#333] font-semibold">
                {{ item.no || '-' }}
              </view>
              <dict-tag :type="DICT_TYPE.WMS_ORDER_STATUS" :value="item.status" />
            </view>
            <view class="mb-12rpx text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">单据日期：</text>
              <text>{{ formatDate(item.orderTime) || '-' }}</text>
            </view>
            <view class="mb-12rpx text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">来源仓库：</text>
              <text>{{ item.sourceWarehouseName || '-' }}</text>
            </view>
            <view class="mb-12rpx text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">目标仓库：</text>
              <text>{{ item.targetWarehouseName || '-' }}</text>
            </view>
            <view class="flex items-center justify-between text-28rpx text-[#666]">
              <text>数量：{{ formatQuantity(item.totalQuantity) || '0.00' }}</text>
              <text>金额：{{ formatPrice(item.totalPrice) || '0.00' }}</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['wms:movement-order:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
