<!-- 销售退货列表页 -->
<script lang="ts" setup>
import type { ErpSaleReturnPageReqVO, ErpSaleReturnRespVO } from '@/api/erp/sale/return'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getSaleReturnPage } from '@/api/erp/sale/return'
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
const list = ref<ErpSaleReturnRespVO[]>([])
const pagingRef = ref<ZPagingRef<ErpSaleReturnRespVO>>()
const queryParams = ref<ErpSaleReturnPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 获取未退金额 */
function getUnrefundedPrice(item: ErpSaleReturnRespVO) {
  return Number(item.totalPrice || 0) - Number(item.refundPrice || 0)
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getSaleReturnPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: ErpSaleReturnPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}
/** 新增销售退货 */
function handleForm() {
  uni.navigateTo({ url: '/pages-erp/sale/return/form/index' })
}

/** 查看销售退货详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-erp/sale/return/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('erp:sale-return:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('erp:sale-return:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="销售退货" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 列表 -->
    <z-paging ref="pagingRef" v-model="list" :fixed="false" class="min-h-0 flex-1" :default-page-size="10" :refresher-enabled="true" :inside-more="true" :loading-more-default-as-loading="true" empty-view-text="暂无销售退货数据" @query="queryList">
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
                <text class="mr-8rpx text-[#999]">客户：</text>{{ item.customerName || '-' }}
              </view>
              <view v-if="item.productNames" class="mb-12rpx text-28rpx text-[#666]">
                <text class="mr-8rpx text-[#999]">产品：</text>
                <text class="line-clamp-1">{{ item.productNames }}</text>
              </view>
              <view class="mb-12rpx text-28rpx text-[#666]">
                <text class="mr-8rpx text-[#999]">退货时间：</text>{{ formatDateTime(item.returnTime) || '-' }}
              </view>
              <view v-if="item.orderNo" class="mb-12rpx text-28rpx text-[#666]">
                <text class="mr-8rpx text-[#999]">关联订单：</text>{{ item.orderNo }}
              </view>
              <view class="mb-12rpx flex text-28rpx text-[#666]">
                <view class="flex-1">
                  <text class="mr-8rpx text-[#999]">总数量：</text>{{ formatCount(item.totalCount) }}
                </view>
                <view class="flex-1">
                  <text class="mr-8rpx text-[#999]">应退：</text>{{ formatMoney(item.totalPrice) }}
                </view>
              </view>
              <view class="flex text-28rpx text-[#666]">
                <view class="flex-1">
                  <text class="mr-8rpx text-[#999]">已退：</text>{{ formatMoney(item.refundPrice) }}
                </view>
                <view class="flex-1">
                  <text class="mr-8rpx text-[#999]">未退：</text>{{ formatMoney(getUnrefundedPrice(item)) }}
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab v-if="hasAccessByCodes(['erp:sale-return:create'])" position="right-bottom" type="primary" :expandable="false" @click="handleForm" />
  </view>
</template>
