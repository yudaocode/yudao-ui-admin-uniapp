<!-- 往来企业列表页 -->
<script lang="ts" setup>
import type { WmsMerchantPageReqVO, WmsMerchantRespVO } from '@/api/wms/md/merchant'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getMerchantPage } from '@/api/wms/md/merchant'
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
const list = ref<WmsMerchantRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<WmsMerchantRespVO>>() // 分页组件引用
const queryParams = ref<WmsMerchantPageReqVO>({}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getMerchantPage({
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
function handleQuery(data?: WmsMerchantPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增往来企业 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-wms/md/merchant/form/index',
  })
}

/** 查看往来企业详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-wms/md/merchant/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('wms:merchant:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('wms:merchant:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="往来企业"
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
      empty-view-text="暂无往来企业数据"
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
                {{ item.name || '-' }}
              </view>
              <dict-tag :type="DICT_TYPE.WMS_MERCHANT_TYPE" :value="item.type" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">企业编号：</text>
              <text>{{ item.code || '-' }}</text>
            </view>
            <view v-if="item.contact || item.mobile" class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">联系人：</text>
              <text>{{ item.contact || '-' }} {{ item.mobile || '' }}</text>
            </view>
            <view v-if="item.address" class="flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">地址：</text>
              <text class="line-clamp-1">{{ item.address }}</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['wms:merchant:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
