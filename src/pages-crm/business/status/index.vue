<!-- 商机状态组列表页 -->
<script lang="ts" setup>
import type { CrmBusinessStatusRespVO } from '@/api/crm/business/status'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getBusinessStatusPage } from '@/api/crm/business/status'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<CrmBusinessStatusRespVO[]>([])
const pagingRef = ref<ZPagingRef<CrmBusinessStatusRespVO>>()
const queryParams = ref<Record<string, any>>({}) // 查询参数；后端分页入参只有 PageParam，没有专用 PageReqVO

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载商机状态组分页 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getBusinessStatusPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: Record<string, any>) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增商机状态组 */
function handleForm() {
  uni.navigateTo({ url: '/pages-crm/business/status/form/index' })
}

/** 查看商机状态组详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-crm/business/status/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('crm:businessStatus:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('crm:businessStatus:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="商机状态组"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 商机状态组列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无商机状态组数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view v-for="item in list" :key="item.id" class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm" @click="handleDetail(item.id)">
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.name }}
            </view>
          </view>
          <view class="text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">阶段数：</text>{{ item.statuses?.length || 0 }}
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab v-if="hasAccessByCodes(['crm:business-status:create'])" position="right-bottom" type="primary" :expandable="false" @click="handleForm" />
  </view>
</template>
