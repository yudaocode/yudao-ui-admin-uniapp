<!-- 团队考勤列表页 -->
<script lang="ts" setup>
import type { OaAttendancePageReqVO, OaAttendanceRespVO } from '@/api/oa/attendance'
import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getAttendancePage } from '@/api/oa/attendance'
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

const list = ref<OaAttendanceRespVO[]>([])
const pagingRef = ref<ZPagingRef<OaAttendanceRespVO>>()
const queryParams = ref<OaAttendancePageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getAttendancePage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索按钮操作 */
function handleQuery(data?: OaAttendancePageReqVO) {
  queryParams.value = { ...data }
  reload()
}

/** 重置按钮操作 */
function handleReset() {
  handleQuery()
}

/** 重新加载 */
function reload() {
  pagingRef.value?.reload()
}

/** 查看详情 */
function handleDetail(item: OaAttendanceRespVO) {
  uni.navigateTo({
    url: `/pages-oa/attendance/detail/index?id=${item.id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('oa:attendance:reload', reload)
})

/** 卸载 */
onUnload(() => {
  uni.$off('oa:attendance:reload', reload)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="团队考勤"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 考勤列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无考勤数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white"
          @click="handleDetail(item)"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-center justify-between gap-12rpx">
              <text class="line-clamp-1 min-w-0 flex-1 text-32rpx text-[#333] font-semibold">
                {{ item.userName }}<text v-if="item.deptName" class="ml-12rpx text-24rpx text-[#999] font-normal">{{ item.deptName }}</text>
              </text>
              <dict-tag :type="DICT_TYPE.OA_ATTENDANCE_STATUS" :value="item.status" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">考勤类型：</text>
              <dict-tag :type="DICT_TYPE.OA_ATTENDANCE_TYPE" :value="item.type" />
            </view>
            <view class="flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">考勤时间：</text>
              <text>{{ formatDateTime(item.attendanceTime) }}</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
