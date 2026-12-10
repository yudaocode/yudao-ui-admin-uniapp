<!-- 设备分组列表页 -->
<script lang="ts" setup>
import type { IotDeviceGroupPageReqVO, IotDeviceGroupRespVO } from '@/api/iot/device/group'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getDeviceGroupPage } from '@/api/iot/device/group'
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
const list = ref<IotDeviceGroupRespVO[]>([])
const pagingRef = ref<ZPagingRef<IotDeviceGroupRespVO>>()
const queryParams = ref<IotDeviceGroupPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询设备分组列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getDeviceGroupPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: IotDeviceGroupPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增设备分组 */
function handleForm() {
  uni.navigateTo({ url: '/pages-iot/device/group/form/index' })
}

/** 查看设备分组详情 */
function handleDetail(item: IotDeviceGroupRespVO) {
  uni.navigateTo({ url: `/pages-iot/device/group/detail/index?id=${item.id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('iot:device-group:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('iot:device-group:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar title="设备分组" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 设备分组列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无设备分组数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item)"
        >
          <view class="mb-16rpx flex items-center justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.name }}
            </view>
            <view class="shrink-0">
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </view>
          </view>
          <view class="mb-12rpx flex text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">设备数量：</text>
            {{ item.deviceCount || 0 }}
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">描述：</text>
            {{ item.description || '-' }}
          </view>
          <view class="text-24rpx text-[#999]">
            创建时间：{{ formatDateTime(item.createTime) || '-' }}
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['iot:device-group:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
