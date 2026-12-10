<!-- 库位列表页 -->
<script lang="ts" setup>
import type { MesWmWarehouseAreaPageReqVO, MesWmWarehouseAreaRespVO } from '@/api/mes/wm/warehouse/area'
import type { MesWmWarehouseLocationRespVO } from '@/api/mes/wm/warehouse/location'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { getWarehouseAreaPage } from '@/api/mes/wm/warehouse/area'
import { getWarehouseLocation } from '@/api/mes/wm/warehouse/location'
import { useAccess } from '@/hooks/useAccess'
import BarcodeDetailPopup from '@/pages-mes/wm/barcode/components/barcode-detail-popup.vue'
import { navigateBackPlus } from '@/utils'
import { BarcodeBizTypeEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'

import SearchForm from './modules/search-form.vue'

const props = defineProps<{
  locationId?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<MesWmWarehouseAreaRespVO[]>([])
const pagingRef = ref<ZPagingRef<MesWmWarehouseAreaRespVO>>()
const queryParams = ref<MesWmWarehouseAreaPageReqVO>({})
const currentLocation = ref<MesWmWarehouseLocationRespVO>() // 当前库区上下文
const routeLocationId = computed(() => props.locationId ? parseId(props.locationId) : undefined)
const barcodeDetailPopupRef = ref<InstanceType<typeof BarcodeDetailPopup>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-statistics/mes/home/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getWarehouseAreaPage({
      ...queryParams.value,
      locationId: queryParams.value.locationId ?? routeLocationId.value,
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
function handleQuery(data?: MesWmWarehouseAreaPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery({ locationId: currentLocation.value?.id ?? routeLocationId.value })
}

/** 新增库位 */
function handleForm() {
  const warehouseId = currentLocation.value?.warehouseId
  const locationId = currentLocation.value?.id ?? routeLocationId.value
  const query = [
    warehouseId ? `warehouseId=${warehouseId}` : '',
    locationId ? `locationId=${locationId}` : '',
  ].filter(Boolean).join('&')
  uni.navigateTo({ url: `/pages-mes/wm/warehouse/area/form/index${query ? `?${query}` : ''}` })
}

/** 查看库位详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mes/wm/warehouse/area/detail/index?id=${id}` })
}

/** 查看条码 */
function handleBarcode(item: MesWmWarehouseAreaRespVO) {
  barcodeDetailPopupRef.value?.openByBusiness(
    item.id,
    BarcodeBizTypeEnum.AREA,
    item.code,
    item.name,
  )
}

/** 加载库区上下文 */
async function loadLocationContext() {
  if (!routeLocationId.value) {
    return
  }
  queryParams.value = {
    ...queryParams.value,
    locationId: routeLocationId.value,
  }
  try {
    currentLocation.value = await getWarehouseLocation(routeLocationId.value)
  } catch {}
}

/** 初始化 */
onMounted(async () => {
  await loadLocationContext()
  uni.$on('mes:wm:warehouse-area:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mes:wm:warehouse-area:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="库位" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 当前库区 -->
    <view v-if="currentLocation" class="bg-[#e6f4ff] px-24rpx py-16rpx text-26rpx text-[#0958d9]">
      当前仓库/库区：{{ currentLocation.warehouseName || '-' }} / {{ currentLocation.name || `#${currentLocation.id}` }}
    </view>

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 列表 -->
    <z-paging ref="pagingRef" v-model="list" :fixed="false" class="min-h-0 flex-1" :default-page-size="10" :refresher-enabled="true" :inside-more="true" :loading-more-default-as-loading="true" empty-view-text="暂无库位数据" @query="queryList">
      <view class="p-24rpx">
        <view v-for="item in list" :key="item.id" class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm" @click="handleDetail(item.id)">
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                {{ item.name || '-' }}
              </view>
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </view>
            <view class="text-26rpx text-[#666] space-y-8rpx">
              <view>编码：{{ item.code || '-' }}</view>
              <view>仓库：{{ item.warehouseName || '-' }} / 库区：{{ item.locationName || '-' }}</view>
              <view>面积：{{ item.area ?? '-' }} ㎡ | 载重：{{ item.maxLoad ?? '-' }}kg</view>
              <view>位置：{{ item.positionX ?? '-' }}, {{ item.positionY ?? '-' }}, {{ item.positionZ ?? '-' }}</view>
              <view v-if="item.frozen" class="text-[#f56c6c]">
                已冻结
              </view>
            </view>
            <view class="mt-16rpx flex flex-wrap justify-end gap-16rpx">
              <wd-button
                v-if="hasAccessByCodes(['mes:wm-barcode:query'])"
                size="small"
                type="primary"
                variant="plain"
                @click.stop="handleBarcode(item)"
              >
                条码
              </wd-button>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab v-if="hasAccessByCodes(['mes:wm-warehouse:create'])" position="right-bottom" type="primary" :expandable="false" @click="handleForm" />

    <!-- 条码详情弹窗 -->
    <BarcodeDetailPopup ref="barcodeDetailPopupRef" />
  </view>
</template>
