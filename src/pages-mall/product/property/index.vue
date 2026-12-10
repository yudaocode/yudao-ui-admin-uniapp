<!-- 商品属性列表页 -->
<script lang="ts" setup>
import type { ProductPropertyPageReqVO, ProductPropertyRespVO } from '@/api/mall/product/property'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getPropertyPage } from '@/api/mall/product/property'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<ProductPropertyRespVO[]>([])
const pagingRef = ref<ZPagingRef<ProductPropertyRespVO>>()
const queryParams = ref<ProductPropertyPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getPropertyPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: ProductPropertyPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增属性 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mall/product/property/form/index' })
}

/** 查看商品属性详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/product/property/detail/index?id=${id}` })
}

/** 查看该属性的属性值列表 */
function handleViewValues(item: ProductPropertyRespVO) {
  uni.navigateTo({ url: `/pages-mall/product/property/value/index?propertyId=${item.id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mall:product-property:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:product-property:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="商品属性"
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
      empty-view-text="暂无属性数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="mb-12rpx truncate text-32rpx text-[#333] font-semibold">
            {{ item.name || '-' }}
          </view>
          <view class="mb-12rpx truncate text-26rpx text-[#999]">
            {{ item.remark || '暂无备注' }}
          </view>
          <view class="mb-12rpx flex items-center text-26rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">创建时间：</text>
            <text>{{ formatDateTime(item.createTime) || '-' }}</text>
          </view>
          <!-- 属性值入口 -->
          <view class="mt-16rpx flex items-center justify-end border-t border-[#f0f0f0] pt-16rpx">
            <view class="flex items-center" @click.stop="handleViewValues(item)">
              <text class="text-26rpx text-[#1890ff]">属性值</text>
              <wd-icon name="arrow-right" size="12px" color="#1890ff" />
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['product:property:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
