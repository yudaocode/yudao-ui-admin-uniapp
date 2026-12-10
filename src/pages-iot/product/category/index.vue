<!-- 产品分类列表页 -->
<script lang="ts" setup>
import type { IotProductCategoryPageReqVO, IotProductCategoryRespVO } from '@/api/iot/product/category'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getProductCategoryPage } from '@/api/iot/product/category'
import { useAccess } from '@/hooks/useAccess'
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

const { hasAccessByCodes } = useAccess()
const list = ref<IotProductCategoryRespVO[]>([])
const pagingRef = ref<ZPagingRef<IotProductCategoryRespVO>>()
const queryParams = ref<IotProductCategoryPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getProductCategoryPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: IotProductCategoryPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增产品分类 */
function handleForm() {
  uni.navigateTo({ url: '/pages-iot/product/category/form/index' })
}

/** 查看产品分类详情 */
function handleDetail(id?: number) {
  uni.navigateTo({ url: `/pages-iot/product/category/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('iot:product-category:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('iot:product-category:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar title="产品分类" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 产品分类列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无产品分类数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view v-for="item in list" :key="item.id" class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm" @click="handleDetail(item.id)">
          <view class="mb-16rpx flex items-center justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.name }}
            </view>
            <view class="shrink-0">
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </view>
          </view>
          <view class="mb-12rpx flex text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">分类编号：</text>{{ item.id }}
          </view>
          <view class="mb-12rpx flex text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">排序：</text>{{ item.sort }}
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">描述：</text>{{ item.description || '-' }}
          </view>
          <view class="text-24rpx text-[#999]">
            创建时间：{{ formatDateTime(item.createTime) || '-' }}
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab v-if="hasAccessByCodes(['iot:product-category:create'])" position="right-bottom" type="primary" :expandable="false" @click="handleForm" />
  </view>
</template>
