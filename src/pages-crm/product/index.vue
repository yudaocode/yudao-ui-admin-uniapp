<!-- 产品列表页 -->
<script lang="ts" setup>
import type { CrmProductPageReqVO, CrmProductRespVO } from '@/api/crm/product'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getProductPage } from '@/api/crm/product'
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
const list = ref<CrmProductRespVO[]>([])
const pagingRef = ref<ZPagingRef<CrmProductRespVO>>()
const queryParams = ref<CrmProductPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载产品分页 */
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
function handleQuery(data?: CrmProductPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增产品 */
function handleForm() {
  uni.navigateTo({ url: '/pages-crm/product/form/index' })
}

/** 查看产品详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-crm/product/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('crm:product:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('crm:product:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="产品管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 产品列表 -->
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
        <view v-for="item in list" :key="item.id" class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm" @click="handleDetail(item.id)">
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.name }}
            </view>
            <view class="flex flex-wrap justify-end gap-8rpx">
              <dict-tag v-if="item.status !== undefined && item.status !== null" :type="DICT_TYPE.CRM_PRODUCT_STATUS" :value="item.status" />
              <dict-tag v-if="item.unit !== undefined && item.unit !== null" :type="DICT_TYPE.CRM_PRODUCT_UNIT" :value="item.unit" />
            </view>
          </view>
          <view v-if="item.no" class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">编码：</text>{{ item.no }}
          </view>
          <view v-if="item.categoryName" class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">分类：</text>{{ item.categoryName }}
          </view>
          <view v-if="item.price !== undefined && item.price !== null" class="text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">价格：</text>{{ formatMoney(item.price) }}
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab v-if="hasAccessByCodes(['crm:product:create'])" position="right-bottom" type="primary" :expandable="false" @click="handleForm" />
  </view>
</template>
