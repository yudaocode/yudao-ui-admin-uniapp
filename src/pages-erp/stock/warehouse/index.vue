<!-- 仓库列表页 -->
<script lang="ts" setup>
import type { ErpWarehousePageReqVO, ErpWarehouseRespVO } from '@/api/erp/stock/warehouse'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getWarehousePage } from '@/api/erp/stock/warehouse'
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
const list = ref<ErpWarehouseRespVO[]>([])
const pagingRef = ref<ZPagingRef<ErpWarehouseRespVO>>()
const queryParams = ref<ErpWarehousePageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getWarehousePage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: ErpWarehousePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增仓库 */
function handleForm() {
  uni.navigateTo({ url: '/pages-erp/stock/warehouse/form/index' })
}

/** 查看仓库详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-erp/stock/warehouse/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('erp:warehouse:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('erp:warehouse:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="仓库管理" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 列表 -->
    <z-paging ref="pagingRef" v-model="list" :fixed="false" class="min-h-0 flex-1" :default-page-size="10" :refresher-enabled="true" :inside-more="true" :loading-more-default-as-loading="true" empty-view-text="暂无仓库数据" @query="queryList">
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
                  {{ item.name || '-' }}
                </view>
                <view class="flex items-center gap-8rpx">
                  <wd-tag v-if="item.defaultStatus" type="primary" plain>
                    默认
                  </wd-tag>
                  <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
                </view>
              </view>
              <view v-if="item.address" class="mb-12rpx text-28rpx text-[#666]">
                <text class="mr-8rpx text-[#999]">地址：</text>{{ item.address }}
              </view>
              <view v-if="item.principal" class="mb-12rpx text-28rpx text-[#666]">
                <text class="mr-8rpx text-[#999]">负责人：</text>{{ item.principal }}
              </view>
              <view class="mb-12rpx flex text-28rpx text-[#666]">
                <view class="flex-1">
                  <text class="mr-8rpx text-[#999]">仓储费：</text>{{ formatMoney(item.warehousePrice) }}
                </view>
                <view class="flex-1">
                  <text class="mr-8rpx text-[#999]">搬运费：</text>{{ formatMoney(item.truckagePrice) }}
                </view>
              </view>
              <view v-if="item.remark" class="text-28rpx text-[#666]">
                <text class="mr-8rpx text-[#999]">备注：</text>
                <text class="line-clamp-1">{{ item.remark }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab v-if="hasAccessByCodes(['erp:warehouse:create'])" position="right-bottom" type="primary" :expandable="false" @click="handleForm" />
  </view>
</template>
