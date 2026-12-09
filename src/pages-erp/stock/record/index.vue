<!-- 库存明细列表页 -->
<script lang="ts" setup>
import type { ErpStockRecordPageReqVO, ErpStockRecordRespVO } from '@/api/erp/stock/record'

import { ref } from 'vue'

import { getStockRecordPage } from '@/api/erp/stock/record'
import { formatCount } from '@/pages-erp/utils/format'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<ErpStockRecordRespVO[]>([])
const pagingRef = ref<ZPagingRef<ErpStockRecordRespVO>>()
const queryParams = ref<ErpStockRecordPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 获取数量颜色 */
function getCountClass(value?: any) {
  const count = Number(value || 0)
  if (count > 0) {
    return 'text-[#16a34a]'
  }
  if (count < 0) {
    return 'text-[#dc2626]'
  }
  return 'text-[#333]'
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getStockRecordPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: ErpStockRecordPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看库存明细详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-erp/stock/record/detail/index?id=${id}` })
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="库存明细" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 列表 -->
    <z-paging ref="pagingRef" v-model="list" :fixed="false" class="min-h-0 flex-1" :default-page-size="10" :refresher-enabled="true" :inside-more="true" :loading-more-default-as-loading="true" empty-view-text="暂无库存明细数据" @query="queryList">
      <view class="p-24rpx">
        <view v-for="item in list" :key="item.id" class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm" @click="handleDetail(item.id)">
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                {{ item.productName || '-' }}
              </view>
              <dict-tag :type="DICT_TYPE.ERP_STOCK_RECORD_BIZ_TYPE" :value="item.bizType" />
            </view>
            <view class="grid grid-cols-2 mb-12rpx gap-12rpx text-28rpx text-[#666]">
              <view>
                <text class="text-[#999]">分类：</text>{{ item.categoryName || '-' }}
              </view>
              <view>
                <text class="text-[#999]">单位：</text>{{ item.unitName || '-' }}
              </view>
            </view>
            <view class="mb-12rpx text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">仓库：</text>{{ item.warehouseName || '-' }}
            </view>
            <view class="mb-12rpx text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">业务单号：</text>{{ item.bizNo || '-' }}
            </view>
            <view class="grid grid-cols-2 mb-16rpx gap-12rpx rounded-12rpx bg-[#f8fafc] p-16rpx text-center">
              <view>
                <view class="text-22rpx text-[#999]">
                  出入库数量
                </view>
                <view class="mt-4rpx text-30rpx font-semibold" :class="getCountClass(item.count)">
                  {{ formatCount(item.count) }}
                </view>
              </view>
              <view>
                <view class="text-22rpx text-[#999]">
                  库存量
                </view>
                <view class="mt-4rpx text-30rpx text-[#333] font-semibold">
                  {{ formatCount(item.totalCount) }}
                </view>
              </view>
            </view>
            <view class="flex items-center justify-between text-24rpx text-[#999]">
              <text>{{ formatDateTime(item.createTime) || '-' }}</text>
              <text>操作人：{{ item.creatorName || '-' }}</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
