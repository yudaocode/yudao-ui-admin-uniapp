<!-- 设备详情页 -->
<script lang="ts" setup>
import type { MesDvMachineryRespVO } from '@/api/mes/dv/machinery'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { deleteMachinery, getMachinery } from '@/api/mes/dv/machinery'
import { useAccess } from '@/hooks/useAccess'
import BarcodeDetailPopup from '@/pages-mes/wm/barcode/components/barcode-detail-popup.vue'
import { delay, navigateBackPlus } from '@/utils'
import { BarcodeBizTypeEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import MachineryCheckRecordList from './modules/machinery-check-record-list.vue'
import MachineryMaintenRecordList from './modules/machinery-mainten-record-list.vue'
import MachineryRepairRecordList from './modules/machinery-repair-record-list.vue'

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
const detailData = ref<MesDvMachineryRespVO>()
const deleting = ref(false)
const barcodeDetailPopupRef = ref<InstanceType<typeof BarcodeDetailPopup>>()
const tabs = [
  { key: 'basic', title: '基本信息' },
  { key: 'check', title: '点检记录' },
  { key: 'mainten', title: '保养记录' },
  { key: 'repair', title: '维修记录' },
] as const
const tabIndex = ref(0)
const tabType = computed(() => tabs[tabIndex.value]?.key || 'basic')

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/dv/machinery/index')
}

/** Tab 切换 */
function handleTabChange({ index }: { index: number }) {
  tabIndex.value = index
}

/** 加载设备详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getMachinery(props.id as number)
  } finally {
    toast.close()
  }
}

/** 查看条码 */
function handleBarcode() {
  if (!detailData.value?.id) {
    return
  }
  barcodeDetailPopupRef.value?.openByBusiness(
    detailData.value.id,
    BarcodeBizTypeEnum.MACHINERY,
    detailData.value.code,
    detailData.value.name,
  )
}

/** 编辑设备 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({ url: `/pages-mes/dv/machinery/form/index?id=${props.id}` })
}

/** 删除设备 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该设备吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteMachinery(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:dv:machinery:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <wd-navbar title="设备详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- Tab 切换 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" slidable="always" line-theme="text" @change="handleTabChange">
        <wd-tab v-for="tab in tabs" :key="tab.key" :title="tab.title" />
      </wd-tabs>
    </view>

    <!-- 基本信息 -->
    <scroll-view v-if="tabType === 'basic'" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="设备编码" :value="detailData?.code || '-'" />
        <wd-cell title="设备名称" :value="detailData?.name || '-'" />
        <wd-cell title="品牌" :value="detailData?.brand || '-'" />
        <wd-cell title="规格型号" :value="detailData?.specification || '-'" />
        <wd-cell title="设备类型" :value="detailData?.machineryTypeName || '-'" />
        <wd-cell title="所属车间" :value="detailData?.workshopName || '-'" />
        <wd-cell title="设备状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_DV_MACHINERY_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="最近点检时间" :value="formatDateTime(detailData?.lastCheckTime) || '-'" />
        <wd-cell title="最近保养时间" :value="formatDateTime(detailData?.lastMaintenTime) || '-'" />
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 点检记录 -->
    <MachineryCheckRecordList v-else-if="tabType === 'check' && detailData?.id" :machinery-id="detailData.id" />

    <!-- 保养记录 -->
    <MachineryMaintenRecordList v-else-if="tabType === 'mainten' && detailData?.id" :machinery-id="detailData.id" />

    <!-- 维修记录 -->
    <MachineryRepairRecordList v-else-if="tabType === 'repair' && detailData?.id" :machinery-id="detailData.id" />

    <view v-if="detailData && tabType === 'basic'" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" variant="plain" @click="handleBarcode">
          条码
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:dv-machinery:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:dv-machinery:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>

    <!-- 条码详情弹窗 -->
    <BarcodeDetailPopup ref="barcodeDetailPopupRef" />
  </view>
</template>
