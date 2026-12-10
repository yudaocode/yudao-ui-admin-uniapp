<!-- 其他入库详情页 -->
<script lang="ts" setup>
import type { MesWmMiscReceiptRespVO } from '@/api/mes/wm/misc-receipt'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { cancelMiscReceipt, deleteMiscReceipt, getMiscReceipt, submitMiscReceipt } from '@/api/mes/wm/misc-receipt'
import { useAccess } from '@/hooks/useAccess'
import MiscReceiptLineList from '@/pages-mes/wm/miscreceipt/components/misc-receipt-line-list.vue'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesWmMiscReceiptStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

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
const detailData = ref<MesWmMiscReceiptRespVO>()
const deleting = ref(false)
const submitting = ref(false)
const canceling = ref(false)
const canUpdatePrepare = computed(() => (
  hasAccessByCodes(['mes:wm:misc-receipt:update'])
  && detailData.value?.status === MesWmMiscReceiptStatusEnum.PREPARE
))
const canDeletePrepare = computed(() => (
  hasAccessByCodes(['mes:wm:misc-receipt:delete'])
  && detailData.value?.status === MesWmMiscReceiptStatusEnum.PREPARE
))
const canSubmitPrepare = computed(() => (
  hasAccessByCodes(['mes:wm:misc-receipt:update'])
  && detailData.value?.status === MesWmMiscReceiptStatusEnum.PREPARE
))
const canFinishApproved = computed(() => (
  hasAccessByCodes(['mes:wm:misc-receipt:finish'])
  && detailData.value?.status === MesWmMiscReceiptStatusEnum.APPROVED
))
const canCancelApproved = computed(() => (
  hasAccessByCodes(['mes:wm:misc-receipt:update'])
  && detailData.value?.status === MesWmMiscReceiptStatusEnum.APPROVED
))
const hasFooter = computed(() => (
  canUpdatePrepare.value
  || canDeletePrepare.value
  || canSubmitPrepare.value
  || canFinishApproved.value
  || canCancelApproved.value
))

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/miscreceipt/index')
}

/** 加载其他入库详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getMiscReceipt(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑其他入库 */
function handleEdit() {
  uni.navigateTo({
    url: `/pages-mes/wm/miscreceipt/form/index?id=${props.id}`,
  })
}

/** 执行入库 */
function handleFinish() {
  uni.navigateTo({
    url: `/pages-mes/wm/miscreceipt/form/index?id=${props.id}&mode=finish`,
  })
}

/** 删除其他入库 */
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
    await deleteMiscReceipt(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:miscreceipt:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 提交杂项入库单 */
async function handleSubmitReceipt() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认提交该杂项入库单？提交前请确认已维护入库物料，提交后将不能修改。',
    })
  } catch {
    return
  }
  submitting.value = true
  try {
    await submitMiscReceipt(props.id as number)
    toast.success('提交成功')
    // 通知列表刷新
    uni.$emit('mes:wm:miscreceipt:reload')
    await getDetail()
  } finally {
    submitting.value = false
  }
}

/** 取消杂项入库单 */
async function handleCancelReceipt() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认取消该杂项入库单？取消后不可恢复。',
    })
  } catch {
    return
  }
  canceling.value = true
  try {
    await cancelMiscReceipt(props.id as number)
    toast.success('取消成功')
    // 通知列表刷新
    uni.$emit('mes:wm:miscreceipt:reload')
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
      title="MES 其他入库详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="入库单编号" :value="detailData?.code || '-'" />
        <wd-cell title="入库单名称" :value="detailData?.name || '-'" />
        <wd-cell title="杂项类型">
          <dict-tag v-if="detailData?.type != null" :type="DICT_TYPE.MES_WM_MISC_RECEIPT_TYPE" :value="detailData.type" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="来源单据类型" :value="detailData?.sourceDocType || '-'" />
        <wd-cell title="来源单据编号" :value="detailData?.sourceDocCode || '-'" />
        <wd-cell title="入库日期" :value="formatDateTime(detailData?.receiptDate) || '-'" />
        <wd-cell title="单据状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_WM_MISC_RECEIPT_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>

      <MiscReceiptLineList v-if="props.id" :receipt-id="parseId(props.id) as number" readonly />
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
        <wd-button v-if="canFinishApproved" class="flex-1" type="success" @click="handleFinish">
          执行入库
        </wd-button>
        <wd-button v-if="canDeletePrepare" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
        <wd-button v-if="canCancelApproved" class="flex-1" type="danger" :loading="canceling" @click="handleCancelReceipt">
          取消
        </wd-button>
      </view>
    </view>
  </view>
</template>
