<!-- 生产排产列表页 -->
<script lang="ts" setup>
import type { MesProWorkOrderPageReqVO, MesProWorkOrderRespVO } from '@/api/mes/pro/work-order'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getWorkOrderPage } from '@/api/mes/pro/work-order'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesProWorkOrderStatusEnum, MesProWorkOrderTypeEnum } from '@/utils/constants'
import { formatDate } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<MesProWorkOrderRespVO[]>([])
const pagingRef = ref<ZPagingRef<MesProWorkOrderRespVO>>()
const queryParams = ref<MesProWorkOrderPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-statistics/mes/home/index')
}

/** 合并 PC 固定排产筛选 */
function buildBaseQuery(): MesProWorkOrderPageReqVO {
  return {
    ...queryParams.value,
    status: MesProWorkOrderStatusEnum.CONFIRMED,
    type: MesProWorkOrderTypeEnum.SELF,
  }
}

/** 构造待排产工单分页查询 */
function buildPageQuery(pageNo: number, pageSize: number) {
  return {
    ...buildBaseQuery(),
    pageNo,
    pageSize,
  }
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getWorkOrderPage(buildPageQuery(pageNo, pageSize))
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
function handleQuery(data?: MesProWorkOrderPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看生产排产详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mes/pro/task/detail/index?id=${id}&mode=detail` })
}

/** 打开甘特图编辑 */
function handleGanttEdit() {
  uni.navigateTo({ url: '/pages-mes/pro/task/edit/index' })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mes:pro:task:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mes:pro:task:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="生产排产" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 甘特图入口 -->
    <view v-if="hasAccessByCodes(['mes:pro-task:query'])" class="bg-white px-24rpx py-16rpx">
      <wd-button type="primary" block variant="plain" @click="handleGanttEdit">
        甘特图编辑
      </wd-button>
    </view>

    <!-- 列表 -->
    <z-paging ref="pagingRef" v-model="list" :fixed="false" class="min-h-0 flex-1" :default-page-size="10" :refresher-enabled="true" :inside-more="true" :loading-more-default-as-loading="true" empty-view-text="暂无待排产工单" @query="queryList">
      <view class="p-24rpx">
        <view v-for="item in list" :key="item.id" class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
          <view class="p-24rpx" @click="handleDetail(item.id)">
            <view class="mb-16rpx flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1">
                <view class="truncate text-32rpx text-[#333] font-semibold">
                  <text v-if="item.parentId" class="mr-8rpx text-24rpx text-[#999]">子工单</text>{{ item.name || '-' }}
                </view>
                <view class="mt-4rpx text-24rpx text-[#999]">
                  {{ item.code || '-' }}
                </view>
              </view>
              <dict-tag v-if="item.status != null" :type="DICT_TYPE.MES_PRO_WORK_ORDER_STATUS" :value="item.status" />
            </view>
            <view class="mb-14rpx flex flex-wrap gap-10rpx">
              <dict-tag v-if="item.orderSourceType != null" :type="DICT_TYPE.MES_PRO_WORK_ORDER_SOURCE_TYPE" :value="item.orderSourceType" />
              <dict-tag v-if="item.type != null" :type="DICT_TYPE.MES_PRO_WORK_ORDER_TYPE" :value="item.type" />
              <wd-tag v-if="item.parentCode" type="default" plain>
                父工单 {{ item.parentCode }}
              </wd-tag>
            </view>
            <view class="text-26rpx text-[#666] space-y-8rpx">
              <view>产品：{{ item.productCode || '-' }} / {{ item.productName || '-' }}</view>
              <view>规格：{{ item.productSpecification || '-' }} / 单位：{{ item.unitMeasureName || '-' }}</view>
              <view>数量：{{ item.quantity ?? '-' }}，已排产：{{ item.quantityScheduled ?? 0 }}，已生产：{{ item.quantityProduced ?? 0 }}</view>
              <view v-if="item.clientName">
                客户：{{ item.clientCode || '-' }} / {{ item.clientName }}
              </view>
              <view>需求日期：{{ formatDate(item.requestDate) || '-' }}</view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
