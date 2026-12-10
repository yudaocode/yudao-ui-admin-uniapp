<!-- 计量单位列表页 -->
<script lang="ts" setup>
import type { MesMdUnitMeasurePageReqVO, MesMdUnitMeasureRespVO } from '@/api/mes/md/unit-measure'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getUnitMeasurePage } from '@/api/mes/md/unit-measure'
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
const list = ref<MesMdUnitMeasureRespVO[]>([])
const pagingRef = ref<ZPagingRef<MesMdUnitMeasureRespVO>>()
const queryParams = ref<MesMdUnitMeasurePageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-statistics/mes/home/index')
}

/** 格式化换算比例 */
function formatChangeRate(value?: number) {
  return value === undefined || value === null ? '-' : String(value)
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const params = {
      ...queryParams.value,
      pageNo,
      pageSize,
    }
    const data = await getUnitMeasurePage(params)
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
function handleQuery(data?: MesMdUnitMeasurePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增计量单位 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mes/md/unitmeasure/form/index' })
}

/** 查看计量单位详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mes/md/unitmeasure/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mes:md:unitmeasure:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mes:md:unitmeasure:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="计量单位"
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
      empty-view-text="暂无计量单位数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1">
              <view class="truncate text-32rpx text-[#333] font-semibold">
                {{ item.name || '-' }}
              </view>
              <view class="mt-8rpx truncate text-24rpx text-[#999]">
                {{ item.code || '-' }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">单位类型：</text>
            <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="item.primaryFlag" />
          </view>
          <view v-if="!item.primaryFlag" class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">换算比例：</text>{{ formatChangeRate(item.changeRate) }}
          </view>
          <view v-if="item.remark" class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">备注：</text>{{ item.remark }}
          </view>
          <view v-if="item.createTime" class="text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">创建时间：</text>{{ formatDateTime(item.createTime) }}
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['mes:md-unit-measure:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
