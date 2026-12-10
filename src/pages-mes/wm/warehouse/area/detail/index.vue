<!-- 库位详情页 -->
<script lang="ts" setup>
import type { MesWmWarehouseAreaRespVO } from '@/api/mes/wm/warehouse/area'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'

import { deleteWarehouseArea, getWarehouseArea } from '@/api/mes/wm/warehouse/area'
import { useAccess } from '@/hooks/useAccess'
import BarcodeDetailPopup from '@/pages-mes/wm/barcode/components/barcode-detail-popup.vue'
import { delay, navigateBackPlus } from '@/utils'
import { BarcodeBizTypeEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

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
const detailData = ref<MesWmWarehouseAreaRespVO>()
const deleting = ref(false)
const barcodeDetailPopupRef = ref<InstanceType<typeof BarcodeDetailPopup>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/warehouse/area/index')
}

/** 加载库位详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getWarehouseArea(props.id as number)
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
    BarcodeBizTypeEnum.AREA,
    detailData.value.code,
    detailData.value.name,
  )
}

/** 编辑库位 */
function handleEdit() {
  uni.navigateTo({ url: `/pages-mes/wm/warehouse/area/form/index?id=${props.id}` })
}

/** 删除库位 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该库位吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteWarehouseArea(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:warehouse-area:reload')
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
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar title="库位详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="库位编码" :value="detailData?.code || '-'" />
        <wd-cell title="库位名称" :value="detailData?.name || '-'" />
        <wd-cell title="所属仓库" :value="detailData?.warehouseName || '-'" />
        <wd-cell title="所属库区" :value="detailData?.locationName || '-'" />
        <wd-cell title="面积" :value="detailData?.area != null ? `${detailData.area} ㎡` : '-'" />
        <wd-cell title="最大载重" :value="detailData?.maxLoad != null ? `${detailData.maxLoad} kg` : '-'" />
        <wd-cell title="位置X" :value="detailData?.positionX ?? '-'" />
        <wd-cell title="位置Y" :value="detailData?.positionY ?? '-'" />
        <wd-cell title="位置Z" :value="detailData?.positionZ ?? '-'" />
        <wd-cell title="状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" /><text v-else>-</text>
        </wd-cell>
        <wd-cell title="是否冻结" :value="detailData?.frozen ? '是' : '否'" />
        <wd-cell title="允许物料混放" :value="detailData?.allowItemMixing ? '是' : '否'" />
        <wd-cell title="允许批次混放" :value="detailData?.allowBatchMixing ? '是' : '否'" />
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="detailData" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['mes:wm-barcode:query'])"
          class="flex-1"
          variant="plain"
          @click="handleBarcode"
        >
          条码
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:wm-warehouse:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:wm-warehouse:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>

    <!-- 条码详情弹窗 -->
    <BarcodeDetailPopup ref="barcodeDetailPopupRef" />
  </view>
</template>
