<!-- 库存台账详情页 -->
<script lang="ts" setup>
import type { MesWmMaterialStockRespVO } from '@/api/mes/wm/material-stock'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { getMaterialStock, updateMaterialStockFrozen } from '@/api/mes/wm/material-stock'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { formatDate, formatDateTime } from '@/utils/date'

const props = defineProps<{
  id?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<MesWmMaterialStockRespVO>()
const frozenLoading = ref(false)
const quantityText = computed(() => {
  if (!detailData.value) {
    return '-'
  }
  return `${detailData.value.quantity ?? '-'} ${detailData.value.unitMeasureName || ''}`.trim()
})
const canOperate = computed(() => {
  return Boolean(detailData.value?.batchId || detailData.value?.areaId)
    || hasAccessByCodes(['mes:wm-material-stock:update'])
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/materialstock/index')
}

/** 加载库存台账详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getMaterialStock(props.id as number)
  } finally {
    toast.close()
  }
}

/** 查看批次详情 */
function handleBatchDetail() {
  if (!detailData.value?.batchId) {
    return
  }
  uni.navigateTo({
    url: `/pages-mes/wm/batch/detail/index?id=${detailData.value.batchId}`,
  })
}

/** 查看库位详情 */
function handleAreaDetail() {
  if (!detailData.value?.areaId) {
    return
  }
  uni.navigateTo({
    url: `/pages-mes/wm/warehouse/area/detail/index?id=${detailData.value.areaId}`,
  })
}

/** 冻结状态切换 */
async function handleFrozenChange() {
  if (!detailData.value || frozenLoading.value) {
    return
  }
  const targetFrozen = !detailData.value.frozen
  const actionText = targetFrozen ? '冻结' : '解冻'
  try {
    await dialog.confirm({
      title: `${actionText}确认`,
      msg: `确定要${actionText}该库存记录吗？`,
    })
  } catch {
    return
  }
  frozenLoading.value = true
  try {
    await updateMaterialStockFrozen({ id: detailData.value.id, frozen: targetFrozen })
    toast.success(`${actionText}成功`)
    detailData.value.frozen = targetFrozen
    // 通知列表刷新
    uni.$emit('mes:wm:materialstock:reload')
    await getDetail()
  } finally {
    frozenLoading.value = false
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
    <wd-navbar
      title="MES 库存台账详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view class="p-24rpx">
      <wd-cell-group border>
        <wd-cell title="产品物料编码" :value="detailData?.itemCode || '-'" />
        <wd-cell title="产品物料名称" :value="detailData?.itemName || '-'" />
        <wd-cell title="规格型号" :value="detailData?.specification || '-'" />
        <wd-cell title="在库数量" :value="quantityText" />
        <wd-cell title="批次号" :value="detailData?.batchCode || '-'" />
        <wd-cell title="仓库" :value="detailData?.warehouseName || '-'" />
        <wd-cell title="库区" :value="detailData?.locationName || '-'" />
        <wd-cell title="库位" :value="detailData?.areaName || '-'" />
        <wd-cell title="供应商" :value="detailData?.vendorName || '-'" />
        <wd-cell title="入库日期" :value="formatDate(detailData?.receiptTime) || '-'" />
        <wd-cell title="冻结状态">
          <view
            class="inline-flex rounded-999rpx px-16rpx py-6rpx text-24rpx"
            :class="detailData?.frozen ? 'bg-[#fff1f0] text-[#f5222d]' : 'bg-[#f6ffed] text-[#52c41a]'"
          >
            {{ detailData?.frozen ? '已冻结' : '可用' }}
          </view>
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>
    </view>

    <!-- 底部操作 -->
    <view v-if="canOperate" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="detailData?.batchId"
          class="flex-1"
          type="primary"
          variant="plain"
          @click="handleBatchDetail"
        >
          查看批次
        </wd-button>
        <wd-button
          v-if="detailData?.areaId"
          class="flex-1"
          type="primary"
          variant="plain"
          @click="handleAreaDetail"
        >
          查看库位
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['mes:wm-material-stock:update'])"
          class="flex-1"
          :type="detailData?.frozen ? 'success' : 'warning'"
          :loading="frozenLoading"
          @click="handleFrozenChange"
        >
          {{ detailData?.frozen ? '解除冻结' : '冻结库存' }}
        </wd-button>
      </view>
    </view>
  </view>
</template>
