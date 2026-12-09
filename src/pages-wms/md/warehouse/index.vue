<!-- 仓库列表页 -->
<script lang="ts" setup>
import type { WmsWarehousePageReqVO, WmsWarehouseRespVO } from '@/api/wms/md/warehouse'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getWarehousePage } from '@/api/wms/md/warehouse'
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
const list = ref<WmsWarehouseRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<WmsWarehouseRespVO>>() // 分页组件引用
const queryParams = ref<WmsWarehousePageReqVO>({}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getWarehousePage({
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
function handleQuery(data?: WmsWarehousePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增仓库 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-wms/md/warehouse/form/index',
  })
}

/** 查看仓库详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-wms/md/warehouse/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('wms:warehouse:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('wms:warehouse:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="仓库管理"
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
      empty-view-text="暂无仓库数据"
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
              <text class="text-24rpx text-[#999]">#{{ item.sort ?? 0 }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">仓库编号：</text>
              <text>{{ item.code || '-' }}</text>
            </view>
            <view v-if="item.remark" class="flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">备注：</text>
              <text class="line-clamp-1">{{ item.remark }}</text>
            </view>
            <view class="mt-12rpx flex items-center text-24rpx text-[#999]">
              <text>创建时间：{{ formatDateTime(item.createTime) || '-' }}</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['wms:warehouse:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
