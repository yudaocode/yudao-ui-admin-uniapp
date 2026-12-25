<!-- 业绩目标列表页 -->
<script lang="ts" setup>
import type { CrmPerformanceConfigPageReqVO, CrmPerformanceConfigRespVO } from '@/api/crm/performance/config'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getPerformanceConfigPage } from '@/api/crm/performance/config'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { BizTypeEnum, PerformanceConfigObjectTypeEnum } from '@/utils/constants'
import { formatYuan } from '@/utils/number'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const now = new Date() // 当前时间，用于默认年份
const list = ref<CrmPerformanceConfigRespVO[]>([])
const pagingRef = ref<ZPagingRef<CrmPerformanceConfigRespVO>>()
const queryParams = ref<CrmPerformanceConfigPageReqVO>(getDefaultQueryParams())

const bizTypeColumns = [
  { label: '销售目标', value: BizTypeEnum.CRM_CONTRACT },
  { label: '回款目标', value: BizTypeEnum.CRM_RECEIVABLE },
] // 目标类型选项
const objectTypeColumns = [
  { label: '部门', value: PerformanceConfigObjectTypeEnum.DEPT },
  { label: '员工', value: PerformanceConfigObjectTypeEnum.USER },
]

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 生成默认查询参数 */
function getDefaultQueryParams(): CrmPerformanceConfigPageReqVO {
  return {
    year: now.getFullYear(),
  }
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getPerformanceConfigPage({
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
function handleQuery(data?: CrmPerformanceConfigPageReqVO) {
  queryParams.value = { ...getDefaultQueryParams(), ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryParams.value = getDefaultQueryParams()
  handleRefresh()
}

/** 新增业绩目标 */
function handleForm() {
  uni.navigateTo({ url: '/pages-crm/performance/config/form/index' })
}

/** 查看业绩目标详情 */
function handleDetail(id: number) {
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-crm/performance/config/detail/index?id=${id}` })
}

/** 获取目标类型名称 */
function getBizTypeLabel(value?: number) {
  return bizTypeColumns.find(item => item.value === value)?.label || ''
}

/** 获取对象类型名称 */
function getObjectTypeLabel(value?: number) {
  return objectTypeColumns.find(item => item.value === value)?.label || ''
}

/** 初始化 */
onMounted(() => {
  uni.$on('crm:performance-config:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('crm:performance-config:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="业绩目标设置"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 目标列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无业绩目标设置"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="mb-16rpx">
            <view class="min-w-0 flex-1">
              <view class="truncate text-32rpx text-[#333] font-semibold">
                {{ item.objectName || '未命名对象' }}
              </view>
              <view class="mt-8rpx text-24rpx text-[#999]">
                {{ item.year }} 年 · {{ getBizTypeLabel(item.bizType) }} · {{ getObjectTypeLabel(item.objectType) }}
              </view>
            </view>
          </view>
          <view class="text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">年度目标：</text>{{ formatYuan(item.yearTargetPrice) }}
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['crm:performance-config:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
