<!-- 采购订单列表页 -->
<script lang="ts" setup>
import type { ErpPurchaseOrderPageReqVO, ErpPurchaseOrderRespVO } from '@/api/erp/purchase/order'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getPurchaseOrderPage } from '@/api/erp/purchase/order'
import { useAccess } from '@/hooks/useAccess'
import { formatCount } from '@/pages-erp/utils/format'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatMoney } from '@/utils/format'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<ErpPurchaseOrderRespVO[]>([])
const pagingRef = ref<ZPagingRef<ErpPurchaseOrderRespVO>>()
const queryParams = ref<ErpPurchaseOrderPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getPurchaseOrderPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: ErpPurchaseOrderPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增采购订单 */
function handleForm() {
  uni.navigateTo({ url: '/pages-erp/purchase/order/form/index' })
}

/** 查看采购订单详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-erp/purchase/order/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('erp:purchase-order:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('erp:purchase-order:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="采购订单" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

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
      empty-view-text="暂无采购订单数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list" :key="item.id"
          class="erp-list-card relative mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view>
            <view class="p-24rpx">
              <view class="mb-16rpx flex items-start justify-between gap-16rpx">
                <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                  {{ item.no || '保存后自动生成' }}
                </view>
                <dict-tag :type="DICT_TYPE.ERP_AUDIT_STATUS" :value="item.status" />
              </view>
              <view class="mb-12rpx text-28rpx text-[#666]">
                <text class="mr-8rpx text-[#999]">供应商：</text>{{ item.supplierName || '-' }}
              </view>
              <view v-if="item.productNames" class="mb-12rpx text-28rpx text-[#666]">
                <text class="mr-8rpx text-[#999]">产品：</text>
                <text class="line-clamp-1">{{ item.productNames }}</text>
              </view>
              <view class="mb-12rpx text-28rpx text-[#666]">
                <text class="mr-8rpx text-[#999]">订单时间：</text>{{ formatDateTime(item.orderTime) || '-' }}
              </view>
              <view class="mb-12rpx flex text-28rpx text-[#666]">
                <view class="flex-1">
                  <text class="mr-8rpx text-[#999]">总数量：</text>{{ formatCount(item.totalCount) }}
                </view>
                <view class="flex-1">
                  <text class="mr-8rpx text-[#999]">入库：</text>{{ formatCount(item.inCount) }}
                </view>
              </view>
              <view class="flex text-28rpx text-[#666]">
                <view class="flex-1">
                  <text class="mr-8rpx text-[#999]">含税金额：</text>{{ formatMoney(item.totalPrice) }}
                </view>
                <view class="flex-1">
                  <text class="mr-8rpx text-[#999]">订金：</text>{{ formatMoney(item.depositPrice) }}
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['erp:purchase-order:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
