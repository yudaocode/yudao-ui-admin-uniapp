<!-- 排班计划列表页 -->
<script lang="ts" setup>
import type { MesCalPlanPageReqVO, MesCalPlanRespVO } from '@/api/mes/cal/plan'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getPlanPage } from '@/api/mes/cal/plan'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<MesCalPlanRespVO[]>([])
const pagingRef = ref<ZPagingRef<MesCalPlanRespVO>>()
const queryParams = ref<MesCalPlanPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-statistics/mes/home/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getPlanPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: MesCalPlanPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增排班计划 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mes/cal/plan/form/index' })
}

/** 查看排班计划详情 */
function handleDetail(item: MesCalPlanRespVO) {
  if (!item.id) return
  uni.navigateTo({ url: `/pages-mes/cal/plan/detail/index?id=${item.id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mes:cal:plan:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mes:cal:plan:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="排班计划" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 列表 -->
    <z-paging ref="pagingRef" v-model="list" :fixed="false" class="min-h-0 flex-1" :default-page-size="10" :refresher-enabled="true" :inside-more="true" :loading-more-default-as-loading="true" empty-view-text="暂无排班计划数据" @query="queryList">
      <view class="p-24rpx">
        <view v-for="item in list" :key="item.id" class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
          <view class="p-24rpx" @click="handleDetail(item)">
            <view class="mb-16rpx flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1">
                <view class="truncate text-32rpx text-[#333] font-semibold">
                  {{ item.name || '-' }}
                </view>
                <view class="mt-4rpx text-24rpx text-[#999]">
                  {{ item.code || '-' }}
                </view>
              </view>
              <dict-tag v-if="item.status != null" :type="DICT_TYPE.MES_CAL_PLAN_STATUS" :value="item.status" />
            </view>
            <view class="mb-12rpx flex flex-wrap gap-12rpx">
              <dict-tag v-if="item.calendarType != null" :type="DICT_TYPE.MES_CAL_CALENDAR_TYPE" :value="item.calendarType" />
              <dict-tag v-if="item.shiftType != null" :type="DICT_TYPE.MES_CAL_SHIFT_TYPE" :value="item.shiftType" />
              <dict-tag v-if="item.shiftMethod != null" :type="DICT_TYPE.MES_CAL_SHIFT_METHOD" :value="item.shiftMethod" />
            </view>
            <view class="text-26rpx text-[#666] space-y-8rpx">
              <view>计划日期：{{ formatDate(item.startDate) || '-' }} 至 {{ formatDate(item.endDate) || '-' }}</view>
              <view v-if="item.shiftCount">
                倒班天数：{{ item.shiftCount }} 天
              </view>
              <view v-if="item.remark">
                备注：{{ item.remark }}
              </view>
              <view>创建时间：{{ formatDateTime(item.createTime) || '-' }}</view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab v-if="hasAccessByCodes(['mes:cal-plan:create'])" position="right-bottom" type="primary" :expandable="false" @click="handleForm" />
  </view>
</template>
