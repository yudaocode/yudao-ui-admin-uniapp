<!-- 工作站详情页 -->
<script lang="ts" setup>
import type { MesMdWorkstationRespVO } from '@/api/mes/md/workstation'

import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteWorkstation, getWorkstation } from '@/api/mes/md/workstation'
import { getSimpleWorkshopList } from '@/api/mes/md/workstation/workshop'
import { getSimpleProcessList } from '@/api/mes/pro/process'
import { getSimpleWarehouseList } from '@/api/mes/wm/warehouse'
import { getSimpleWarehouseAreaList } from '@/api/mes/wm/warehouse/area'
import { getSimpleWarehouseLocationList } from '@/api/mes/wm/warehouse/location'
import { useAccess } from '@/hooks/useAccess'
import BarcodeDetailPopup from '@/pages-mes/wm/barcode/components/barcode-detail-popup.vue'
import { delay, navigateBackPlus } from '@/utils'
import { BarcodeBizTypeEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import WorkstationResourceList from '../components/workstation-resource-list.vue'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
interface MdWorkstationDetail extends MesMdWorkstationRespVO {
  warehouseName?: string
  locationName?: string
  areaName?: string
}
const detailData = ref<MdWorkstationDetail>()
const deleting = ref(false)
const barcodeDetailPopupRef = ref<InstanceType<typeof BarcodeDetailPopup>>()
const tabs = [
  { key: 'basic', title: '基本信息' },
  { key: 'machine', title: '设备资源' },
  { key: 'tool', title: '工装夹具' },
  { key: 'worker', title: '人力资源' },
] as const
const tabIndex = ref(0)
const tabType = computed(() => tabs[tabIndex.value]?.key || 'basic')
const currentResourceType = computed(() => tabType.value === 'basic' ? 'machine' : tabType.value)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/md/workstation/index')
}

/** Tab 切换 */
function handleTabChange({ index }: { index: number }) {
  tabIndex.value = index
}

/** 加载工作站详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  let notFound = false
  try {
    toast.loading('加载中...')
    const data = await getWorkstation(props.id as number)
    notFound = !data
    if (data) {
      const [workshops, processes, warehouses, locations, areas] = await Promise.all([
        getSimpleWorkshopList(),
        getSimpleProcessList(),
        getSimpleWarehouseList(),
        data.warehouseId ? getSimpleWarehouseLocationList(data.warehouseId) : Promise.resolve([]),
        data.locationId ? getSimpleWarehouseAreaList(data.locationId) : Promise.resolve([]),
      ])
      detailData.value = {
        ...data,
        workshopName: data.workshopName || workshops.find(item => item.id === data.workshopId)?.name,
        processName: data.processName || processes.find(item => item.id === data.processId)?.name,
        warehouseName: warehouses.find(item => item.id === data.warehouseId)?.name,
        locationName: locations.find(item => item.id === data.locationId)?.name,
        areaName: areas.find(item => item.id === data.areaId)?.name,
      }
    }
  } finally {
    toast.close()
  }
  if (notFound) {
    toast.warning('记录不存在或已删除')
    return delay(handleBack)
  }
}

/** 查看条码 */
function handleBarcode() {
  if (!detailData.value?.id) {
    return
  }
  barcodeDetailPopupRef.value?.openByBusiness(
    detailData.value.id,
    BarcodeBizTypeEnum.WORKSTATION,
    detailData.value.code,
    detailData.value.name,
  )
}

/** 编辑工作站 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-mes/md/workstation/form/index?id=${id}` })
}

/** 删除工作站 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该工作站吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteWorkstation(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:md:workstation:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(getDetail)
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="工作站详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 标签页 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" slidable="always" line-theme="text" @change="handleTabChange">
        <wd-tab v-for="tab in tabs" :key="tab.key" :title="tab.title" />
      </wd-tabs>
    </view>

    <!-- 基本信息 -->
    <scroll-view v-if="tabType === 'basic'" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="工作站编码" :value="detailData?.code" />
        <wd-cell title="工作站名称" :value="detailData?.name" />
        <wd-cell title="所在车间" :value="detailData?.workshopName" />
        <wd-cell title="工作站地点" :value="detailData?.address" />
        <wd-cell title="所属工序" :value="detailData?.processName" />
        <wd-cell title="线边仓库" :value="detailData?.warehouseName" />
        <wd-cell title="库区" :value="detailData?.locationName" />
        <wd-cell title="库位" :value="detailData?.areaName" />
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>

      <view class="h-160rpx" />
    </scroll-view>

    <!-- 资源列表 -->
    <WorkstationResourceList
      v-else-if="detailData?.id"
      :workstation-id="detailData.id"
      :resource-type="currentResourceType"
      mode="detail"
    />

    <!-- 底部操作 -->
    <view v-if="detailData && tabType === 'basic'" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" variant="plain" @click="handleBarcode">
          条码
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['mes:md-workstation:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['mes:md-workstation:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>

    <!-- 条码详情弹窗 -->
    <BarcodeDetailPopup ref="barcodeDetailPopupRef" />
  </view>
</template>
