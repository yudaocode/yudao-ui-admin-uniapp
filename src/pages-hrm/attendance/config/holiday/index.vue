<!-- 节假日列表页 -->
<script lang="ts" setup>
import type { HrmAttendanceHolidayPageReqVO, HrmAttendanceHolidayRespVO } from '@/api/hrm/attendance/holiday'
import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getAttendanceHolidayPage } from '@/api/hrm/attendance/holiday'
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
const list = ref<HrmAttendanceHolidayRespVO[]>([])
const pagingRef = ref<ZPagingRef<HrmAttendanceHolidayRespVO>>()
const queryParams = ref<HrmAttendanceHolidayPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getAttendanceHolidayPage({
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
function handleQuery(data?: HrmAttendanceHolidayPageReqVO) {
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

/** 新增节假日 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-hrm/attendance/config/holiday/form/index',
  })
}

/** 查看详情 */
function handleDetail(item: HrmAttendanceHolidayRespVO) {
  uni.navigateTo({
    url: `/pages-hrm/attendance/config/holiday/detail/index?id=${item.id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('hrm:attendance:holiday:reload', reload)
})

/** 卸载 */
onUnload(() => {
  uni.$off('hrm:attendance:holiday:reload', reload)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="节假日设置"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 节假日列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无节假日数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item)"
        >
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ formatDate(item.date) }}
            </view>
            <dict-tag
              v-if="item.type != null"
              :type="DICT_TYPE.HRM_ATTENDANCE_HOLIDAY_TYPE"
              :value="item.type"
            />
          </view>
          <view class="text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">创建时间：</text>{{ formatDateTime(item.createTime) }}
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['hrm:attendance:holiday:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
