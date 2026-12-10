<!-- 采购入库详情页 -->
<script lang="ts" setup>
import type { MesWmItemReceiptRespVO } from '@/api/mes/wm/item-receipt'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { cancelItemReceipt, deleteItemReceipt, getItemReceipt, submitItemReceipt } from '@/api/mes/wm/item-receipt'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesWmItemReceiptStatusEnum } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'

import ItemReceiptLineList from '../components/item-receipt-line-list.vue'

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
const detailData = ref<MesWmItemReceiptRespVO>()
const deleting = ref(false)
const submitting = ref(false)
const canceling = ref(false)
const canUpdatePrepare = computed(() => (
  hasAccessByCodes(['mes:wm-item-receipt:update'])
  && detailData.value?.status === MesWmItemReceiptStatusEnum.PREPARE
))
const canDeletePrepare = computed(() => (
  hasAccessByCodes(['mes:wm-item-receipt:delete'])
  && detailData.value?.status === MesWmItemReceiptStatusEnum.PREPARE
))
const canSubmitPrepare = computed(() => (
  hasAccessByCodes(['mes:wm-item-receipt:update'])
  && detailData.value?.status === MesWmItemReceiptStatusEnum.PREPARE
))
const canStockApproving = computed(() => (
  hasAccessByCodes(['mes:wm-item-receipt:update'])
  && detailData.value?.status === MesWmItemReceiptStatusEnum.APPROVING
))
const canFinishApproved = computed(() => (
  hasAccessByCodes(['mes:wm-item-receipt:finish'])
  && detailData.value?.status === MesWmItemReceiptStatusEnum.APPROVED
))
const canCancelActive = computed(() => (
  hasAccessByCodes(['mes:wm-item-receipt:update'])
  && (
    detailData.value?.status === MesWmItemReceiptStatusEnum.APPROVING
    || detailData.value?.status === MesWmItemReceiptStatusEnum.APPROVED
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
  navigateBackPlus('/pages-mes/wm/itemreceipt/index')
}

/** 加载采购入库详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getItemReceipt(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑采购入库 */
function handleEdit() {
  if (!props.id) {
    return
  }
  uni.navigateTo({
    url: `/pages-mes/wm/itemreceipt/form/index?id=${props.id}`,
  })
}

/** 执行上架 */
function handleStock() {
  if (!props.id) {
    return
  }
  uni.navigateTo({
    url: `/pages-mes/wm/itemreceipt/form/index?id=${props.id}&mode=stock`,
  })
}

/** 执行入库 */
function handleFinish() {
  if (!props.id) {
    return
  }
  uni.navigateTo({
    url: `/pages-mes/wm/itemreceipt/form/index?id=${props.id}&mode=finish`,
  })
}

/** 删除采购入库 */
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
    await deleteItemReceipt(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:itemreceipt:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 提交采购入库单 */
async function handleSubmitReceipt() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认提交该采购入库单？提交后将不能修改。',
    })
  } catch {
    return
  }
  submitting.value = true
  try {
    await submitItemReceipt(props.id as number)
    toast.success('提交成功')
    // 通知列表刷新
    uni.$emit('mes:wm:itemreceipt:reload')
    await getDetail()
  } finally {
    submitting.value = false
  }
}

/** 取消采购入库单 */
async function handleCancelReceipt() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认取消该采购入库单？取消后不可恢复。',
    })
  } catch {
    return
  }
  canceling.value = true
  try {
    await cancelItemReceipt(props.id as number)
    toast.success('取消成功')
    // 通知列表刷新
    uni.$emit('mes:wm:itemreceipt:reload')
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
      title="MES 采购入库详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="入库单编号" :value="detailData?.code || '-'" />
        <wd-cell title="入库单名称" :value="detailData?.name || '-'" />
        <wd-cell title="来料检验单" :value="detailData?.iqcCode || '-'" />
        <wd-cell title="到货通知单" :value="detailData?.noticeCode || '-'" />
        <wd-cell title="采购订单号" :value="detailData?.purchaseOrderCode || '-'" />
        <wd-cell title="供应商名称" :value="detailData?.vendorName || '-'" />
        <wd-cell title="入库日期" :value="formatDate(detailData?.receiptDate) || '-'" />
        <wd-cell title="单据状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_WM_ITEM_RECEIPT_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>
      <ItemReceiptLineList v-if="detailData?.id" :receipt-id="detailData.id" :notice-id="detailData.noticeId" readonly />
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
