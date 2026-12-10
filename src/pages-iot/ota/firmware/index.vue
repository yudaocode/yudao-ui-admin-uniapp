<!-- 固件列表页 -->
<script lang="ts" setup>
import type { IotOtaFirmwarePageReqVO, IotOtaFirmwareRespVO } from '@/api/iot/ota/firmware'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getOtaFirmwarePage } from '@/api/iot/ota/firmware'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { formatFileSize, openAttachment } from '@/utils/download'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<IotOtaFirmwareRespVO[]>([])
const pagingRef = ref<ZPagingRef<IotOtaFirmwareRespVO>>()
const queryParams = ref<IotOtaFirmwarePageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询固件列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getOtaFirmwarePage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: IotOtaFirmwarePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增固件 */
function handleForm() {
  uni.navigateTo({ url: '/pages-iot/ota/firmware/form/index' })
}

/** 查看固件详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-iot/ota/firmware/detail/index?id=${id}` })
}

/** 打开固件文件 */
function handleDownload(item: IotOtaFirmwareRespVO) {
  openAttachment(item.fileUrl)
}

/** 初始化 */
onMounted(() => {
  uni.$on('iot:ota-firmware:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('iot:ota-firmware:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar title="OTA 固件" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 固件列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无固件数据"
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
            <view class="min-w-0 flex-1 text-32rpx text-[#333] font-semibold">
              {{ item.name || '-' }}
            </view>
            <view class="shrink-0 text-24rpx text-[#999]">
              #{{ item.id }}
            </view>
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">版本号：</text>
            {{ item.version || '-' }}
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">所属产品：</text>
            {{ item.productName || item.productId || '-' }}
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">文件大小：</text>
            {{ formatFileSize(item.fileSize) }}
          </view>
          <view class="mb-16rpx text-24rpx text-[#999]">
            创建时间：{{ formatDateTime(item.createTime) || '-' }}
          </view>
          <view class="flex justify-end">
            <wd-button size="small" type="primary" variant="plain" @click.stop="handleDownload(item)">
              下载固件
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['iot:ota-firmware:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
