<!-- 产品入库详情页 -->
<script lang="ts" setup>
import type { MesWmProductReceiptRespVO } from '@/api/mes/wm/product-receipt'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { cancelProductReceipt, deleteProductReceipt, getProductReceipt, submitProductReceipt } from '@/api/mes/wm/product-receipt'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesWmProductReceiptStatusEnum } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import ProductReceiptLineList from '../components/product-receipt-line-list.vue'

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
const detailData = ref<MesWmProductReceiptRespVO>()
const deleting = ref(false)
const submitting = ref(false)
const canceling = ref(false)
const canUpdatePrepare = computed(() => (
  hasAccessByCodes(['mes:wm-product-receipt:update'])
  && detailData.value?.status === MesWmProductReceiptStatusEnum.PREPARE
))
const canDeletePrepare = computed(() => (
  hasAccessByCodes(['mes:wm-product-receipt:delete'])
  && detailData.value?.status === MesWmProductReceiptStatusEnum.PREPARE
))
const canSubmitPrepare = computed(() => (
  hasAccessByCodes(['mes:wm-product-receipt:update'])
  && detailData.value?.status === MesWmProductReceiptStatusEnum.PREPARE
))
const canStockApproving = computed(() => (
  hasAccessByCodes(['mes:wm-product-receipt:update'])
  && detailData.value?.status === MesWmProductReceiptStatusEnum.APPROVING
))
const canFinishApproved = computed(() => (
  hasAccessByCodes(['mes:wm-product-receipt:finish'])
  && detailData.value?.status === MesWmProductReceiptStatusEnum.APPROVED
))
const canCancelActive = computed(() => (
  hasAccessByCodes(['mes:wm-product-receipt:update'])
  && (
    detailData.value?.status === MesWmProductReceiptStatusEnum.APPROVING
    || detailData.value?.status === MesWmProductReceiptStatusEnum.APPROVED
  )
))
const hasFooter = computed(() => (
  canUpdatePrepare.value
  || canDeletePrepare.value
  || canSubmitPrepare.value
  || canStockApproving.value
  || canFinishApproved.value
  || canCancelActive.value
))

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/productreceipt/index')
}

/** 加载产品入库详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getProductReceipt(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑产品入库 */
function handleEdit() {
  uni.navigateTo({
    url: `/pages-mes/wm/productreceipt/form/index?id=${props.id}`,
  })
}

/** 执行上架 */
function handleStock() {
  uni.navigateTo({
    url: `/pages-mes/wm/productreceipt/form/index?id=${props.id}&mode=stock`,
  })
}

/** 执行入库 */
function handleFinish() {
  uni.navigateTo({
    url: `/pages-mes/wm/productreceipt/form/index?id=${props.id}&mode=finish`,
  })
}

/** 删除产品入库 */
async function handleDelete() {
  if (!props.id || !detailData.value) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除「${detailData.value.code || detailData.value.name || detailData.value.id}」吗？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteProductReceipt(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:productreceipt:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 提交产品入库单 */
async function handleSubmitReceipt() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认提交该产品入库单？提交后将不能修改。',
    })
  } catch {
    return
  }
  submitting.value = true
  try {
    await submitProductReceipt(props.id as number)
    toast.success('提交成功')
    // 通知列表刷新
    uni.$emit('mes:wm:productreceipt:reload')
    await getDetail()
  } finally {
    submitting.value = false
  }
}

/** 取消产品入库单 */
async function handleCancelReceipt() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认取消该产品入库单？取消后不可恢复。',
    })
  } catch {
    return
  }
  canceling.value = true
  try {
    await cancelProductReceipt(props.id as number)
    toast.success('取消成功')
    // 通知列表刷新
    uni.$emit('mes:wm:productreceipt:reload')
    await getDetail()
  } finally {
    canceling.value = false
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
      title="MES 产品入库详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="入库单编号" :value="detailData?.code || '-'" />
        <wd-cell title="入库单名称" :value="detailData?.name || '-'" />
        <wd-cell title="生产工单" :value="detailData?.workOrderCode || '-'" />
        <wd-cell title="产品物料编码" :value="detailData?.itemCode || '-'" />
        <wd-cell title="产品物料名称" :value="detailData?.itemName || '-'" />
        <wd-cell title="规格型号" :value="detailData?.specification || '-'" />
        <wd-cell title="计量单位" :value="detailData?.unitMeasureName || '-'" />
        <wd-cell title="入库日期" :value="formatDate(detailData?.receiptDate) || '-'" />
        <wd-cell title="单据状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_WM_PRODUCT_RECPT_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>

      <ProductReceiptLineList v-if="props.id" :receipt-id="parseId(props.id) as number" readonly />
      <view class="h-180rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="hasFooter" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="canUpdatePrepare" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="canSubmitPrepare" class="flex-1" type="warning" :loading="submitting" @click="handleSubmitReceipt">
          提交
        </wd-button>
        <wd-button v-if="canStockApproving" class="flex-1" type="success" @click="handleStock">
          执行上架
        </wd-button>
        <wd-button v-if="canFinishApproved" class="flex-1" type="success" @click="handleFinish">
          执行入库
        </wd-button>
        <wd-button v-if="canDeletePrepare" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
        <wd-button v-if="canCancelActive" class="flex-1" type="danger" :loading="canceling" @click="handleCancelReceipt">
          取消
        </wd-button>
      </view>
    </view>
  </view>
</template>
