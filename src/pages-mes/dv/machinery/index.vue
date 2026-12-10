<!-- 设备台账列表页 -->
<script lang="ts" setup>
import type { MesDvMachineryPageReqVO, MesDvMachineryRespVO } from '@/api/mes/dv/machinery'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getMachineryPage } from '@/api/mes/dv/machinery'
import { useAccess } from '@/hooks/useAccess'
import BarcodeDetailPopup from '@/pages-mes/wm/barcode/components/barcode-detail-popup.vue'
import { navigateBackPlus } from '@/utils'
import { BarcodeBizTypeEnum, DICT_TYPE } from '@/utils/constants'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<MesDvMachineryRespVO[]>([])
const pagingRef = ref<ZPagingRef<MesDvMachineryRespVO>>()
const barcodeDetailPopupRef = ref<InstanceType<typeof BarcodeDetailPopup>>()
const queryParams = ref<MesDvMachineryPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-statistics/mes/home/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getMachineryPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: MesDvMachineryPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增设备 */
function handleForm() {
  uni.navigateTo({ url: `/pages-mes/dv/machinery/form/index` })
}

/** 查看设备条码 */
function handleBarcode(item: MesDvMachineryRespVO) {
  if (!item.id)
    return
  barcodeDetailPopupRef.value?.openByBusiness(item.id, BarcodeBizTypeEnum.MACHINERY)
}

/** 查看设备详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mes/dv/machinery/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mes:dv:machinery:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mes:dv:machinery:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="设备台账" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 设备列表 -->
    <z-paging ref="pagingRef" v-model="list" :fixed="false" class="min-h-0 flex-1" :default-page-size="10" :refresher-enabled="true" :inside-more="true" :loading-more-default-as-loading="true" empty-view-text="暂无设备数据" @query="queryList">
      <view class="p-24rpx">
        <view v-for="item in list" :key="item.id" class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm" @click="handleDetail(item.id)">
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                {{ item.name || '-' }}
              </view>
              <dict-tag :type="DICT_TYPE.MES_DV_MACHINERY_STATUS" :value="item.status" />
            </view>
            <view class="text-26rpx text-[#666] space-y-8rpx">
              <view>编码：{{ item.code || '-' }}</view>
              <view>品牌：{{ item.brand || '-' }} / 规格：{{ item.specification || '-' }}</view>
              <view>设备类型：{{ item.machineryTypeName || '-' }}</view>
              <view>所属车间：{{ item.workshopName || '-' }}</view>
              <view v-if="item.remark">
                备注：{{ item.remark }}
              </view>
            </view>
            <wd-button v-if="hasAccessByCodes(['mes:dv-machinery:query'])" class="mt-16rpx" size="small" variant="plain" @click.stop="handleBarcode(item)">
              条码
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <BarcodeDetailPopup ref="barcodeDetailPopupRef" />

    <!-- 新增按钮 -->
    <wd-fab v-if="hasAccessByCodes(['mes:dv-machinery:create'])" position="right-bottom" type="primary" :expandable="false" @click="handleForm" />
  </view>
</template>
