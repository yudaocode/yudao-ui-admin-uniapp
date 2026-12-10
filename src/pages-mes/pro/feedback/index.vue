<!-- 生产报工列表页 -->
<script lang="ts" setup>
import type { MesProFeedbackPageReqVO, MesProFeedbackRespVO } from '@/api/mes/pro/feedback'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getFeedbackPage } from '@/api/mes/pro/feedback'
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
const list = ref<MesProFeedbackRespVO[]>([])
const pagingRef = ref<ZPagingRef<MesProFeedbackRespVO>>()
const queryParams = ref<MesProFeedbackPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-statistics/mes/home/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getFeedbackPage({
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
function handleQuery(data?: MesProFeedbackPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增生产报工 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mes/pro/feedback/form/index' })
}

/** 查看生产报工详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mes/pro/feedback/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mes:pro:feedback:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mes:pro:feedback:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="MES 生产报工管理"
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
      empty-view-text="暂无生产报工数据"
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
            <view class="mb-16rpx flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1">
                <view class="truncate text-32rpx text-[#333] font-semibold">
                  {{ item.code || '-' }}
                </view>
                <view class="mt-6rpx text-24rpx text-[#999]">
                  {{ item.workOrderCode || '-' }} / {{ item.taskCode || '-' }}
                </view>
              </view>
              <dict-tag v-if="item.status != null" :type="DICT_TYPE.MES_PRO_FEEDBACK_STATUS" :value="item.status" />
            </view>
            <view class="mb-14rpx flex flex-wrap gap-12rpx">
              <dict-tag v-if="item.type != null" :type="DICT_TYPE.MES_PRO_FEEDBACK_TYPE" :value="item.type" />
              <wd-tag v-if="item.checkFlag" plain type="warning">
                待质检工序
              </wd-tag>
            </view>
            <view class="text-26rpx text-[#666] space-y-8rpx">
              <view>工作站：{{ item.workstationName || '-' }}</view>
              <view>工序：{{ item.processName || '-' }}</view>
              <view>产品：{{ item.itemCode || '-' }} / {{ item.itemName || '-' }}</view>
              <view>规格：{{ item.itemSpecification || '-' }} / 单位：{{ item.unitMeasureName || '-' }}</view>
              <view>报工数量：{{ item.feedbackQuantity ?? '-' }}</view>
              <view>报工人：{{ item.feedbackUserNickname || '-' }}</view>
              <view>报工时间：{{ formatDateTime(item.feedbackTime) || '-' }}</view>
              <view>审核人：{{ item.approveUserNickname || '-' }}</view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['mes:pro-feedback:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
