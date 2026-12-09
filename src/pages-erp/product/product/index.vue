<!-- 产品列表页 -->
<script lang="ts" setup>
import type { ErpProductPageReqVO, ErpProductRespVO } from '@/api/erp/product/product'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getProductPage } from '@/api/erp/product/product'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatMoney } from '@/utils/format'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<ErpProductRespVO[]>([])
const pagingRef = ref<ZPagingRef<ErpProductRespVO>>()
const queryParams = ref<ErpProductPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getProductPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: ErpProductPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增产品 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-erp/product/product/form/index',
  })
}

/** 查看产品详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-erp/product/product/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('erp:product:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('erp:product:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="产品管理"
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
      empty-view-text="暂无产品数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="erp-list-card relative mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                {{ item.name || '-' }}
              </view>
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </view>
            <view v-if="item.barCode" class="mb-12rpx text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">条码：</text>{{ item.barCode }}
            </view>
            <view v-if="item.standard" class="mb-12rpx text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">规格：</text>{{ item.standard }}
            </view>
            <view class="grid grid-cols-2 mb-12rpx gap-12rpx text-28rpx text-[#666]">
              <view>
                <text class="text-[#999]">分类：</text>{{ item.categoryName || '-' }}
              </view>
              <view>
                <text class="text-[#999]">单位：</text>{{ item.unitName || '-' }}
              </view>
            </view>
            <view class="grid grid-cols-3 gap-12rpx rounded-12rpx bg-[#f8fafc] p-16rpx text-center">
              <view>
                <view class="text-22rpx text-[#999]">
                  采购价
                </view>
                <view class="mt-4rpx text-26rpx text-[#333]">
                  {{ formatMoney(item.purchasePrice) }}
                </view>
              </view>
              <view>
                <view class="text-22rpx text-[#999]">
                  销售价
                </view>
                <view class="mt-4rpx text-26rpx text-[#333]">
                  {{ formatMoney(item.salePrice) }}
                </view>
              </view>
              <view>
                <view class="text-22rpx text-[#999]">
                  最低价
                </view>
                <view class="mt-4rpx text-26rpx text-[#333]">
                  {{ formatMoney(item.minPrice) }}
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['erp:product:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
