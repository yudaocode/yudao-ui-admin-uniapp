<!-- 入库单列表页 -->
<script lang="ts" setup>
import type { WmsReceiptOrderPageReqVO, WmsReceiptOrderRespVO } from '@/api/wms/order/receipt'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getReceiptOrderPage } from '@/api/wms/order/receipt'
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
const list = ref<WmsReceiptOrderRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<WmsReceiptOrderRespVO>>() // 分页组件引用
const queryParams = ref<WmsReceiptOrderPageReqVO>({}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getReceiptOrderPage({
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
function handleQuery(data?: WmsReceiptOrderPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增入库单 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-wms/order/receipt/form/index',
  })
}

/** 查看入库单详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-wms/order/receipt/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('wms:receipt-order:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('wms:receipt-order:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="入库单"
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
      empty-view-text="暂无入库单数据"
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
            <view class="mb-12rpx flex items-center gap-12rpx text-28rpx text-[#666]">
              <dict-tag :type="DICT_TYPE.WMS_RECEIPT_ORDER_TYPE" :value="item.type" />
              <text>{{ formatDate(item.orderTime) || '-' }}</text>
            </view>
            <view class="mb-12rpx text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">业务单号：</text>
              <text>{{ item.bizOrderNo || '-' }}</text>
            </view>
            <view class="mb-12rpx text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">仓库：</text>
              <text>{{ item.warehouseName || '-' }}</text>
            </view>
            <view class="mb-12rpx text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">供应商：</text>
              <text>{{ item.merchantName || '-' }}</text>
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
      v-if="hasAccessByCodes(['wms:receipt-order:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
