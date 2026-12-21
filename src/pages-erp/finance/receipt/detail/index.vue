<!-- 收款单详情页 -->
<script lang="ts" setup>
import type { ErpFinanceReceiptRespVO } from '@/api/erp/finance/receipt'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteFinanceReceipt, getFinanceReceipt, updateFinanceReceiptStatus } from '@/api/erp/finance/receipt'
import { useAccess } from '@/hooks/useAccess'
import { buildErpDocumentDetail } from '@/pages-erp/utils'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, ErpAuditStatusEnum, ErpBizType } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { openAttachment } from '@/utils/download'
import { parseId } from '@/utils/id'
import { formatYuan } from '@/utils/number'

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
const detailData = ref<ErpFinanceReceiptRespVO & Record<string, any>>() // 详情数据（含 buildErpDocumentDetail 补全的展示名）
const deleting = ref(false)
const statusLoading = ref(false) // 审批状态修改中
const items = computed<Record<string, any>[]>(() => Array.isArray(detailData.value?.items) ? detailData.value.items : [])
const canUpdate = computed(() => detailData.value?.status !== ErpAuditStatusEnum.AUDITED && hasAccessByCodes(['erp:finance-receipt:update']))
const canDelete = computed(() => detailData.value?.status !== ErpAuditStatusEnum.AUDITED && hasAccessByCodes(['erp:finance-receipt:delete']))
const canUpdateStatus = computed(() => hasAccessByCodes(['erp:finance-receipt:update-status']) && (detailData.value?.status === ErpAuditStatusEnum.UNAUDITED || detailData.value?.status === ErpAuditStatusEnum.AUDITED))
const nextStatus = computed(() => detailData.value?.status === ErpAuditStatusEnum.UNAUDITED ? ErpAuditStatusEnum.AUDITED : ErpAuditStatusEnum.UNAUDITED)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-erp/finance/receipt/index')
}

/** 获取业务类型名称 */
function getBizTypeName(value?: number) {
  if (value === ErpBizType.SALE_OUT) {
    return '销售出库'
  }
  if (value === ErpBizType.SALE_RETURN) {
    return '销售退货'
  }
  return ''
}

/** 加载收款单详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await buildErpDocumentDetail(await getFinanceReceipt(id), 'finance-receipt')
  } finally {
    toast.close()
  }
}

/** 编辑收款单 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-erp/finance/receipt/form/index?id=${id}` })
}

/** 打开附件 */
function handleOpenFile() {
  if (detailData.value?.fileUrl) {
    openAttachment(detailData.value.fileUrl)
  }
}

/** 删除收款单 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id || deleting.value || statusLoading.value) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该收款单吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteFinanceReceipt([id])
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('erp:finance-receipt:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 审批或反审批收款单 */
async function handleUpdateStatus(status: number) {
  const id = parseId(props.id)
  if (!id || statusLoading.value || deleting.value) {
    return
  }
  const actionName = status === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批'
  try {
    await dialog.confirm({ title: '提示', msg: `确定要${actionName}该收款单吗？` })
  } catch {
    return
  }
  statusLoading.value = true
  try {
    await updateFinanceReceiptStatus(id, status)
    toast.success(`${actionName}成功`)
    uni.$emit('erp:finance-receipt:reload')
    await getDetail()
  } finally {
    statusLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('erp:finance-receipt:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('erp:finance-receipt:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar title="收款单详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="收款单号" :value="detailData?.no" />
        <wd-cell title="客户" :value="detailData?.customerName" />
        <wd-cell title="收款时间" :value="formatDateTime(detailData?.receiptTime)" />
        <wd-cell title="创建人" :value="detailData?.creatorName" />
        <wd-cell title="财务人员" :value="detailData?.financeUserName" />
        <wd-cell title="收款账户" :value="detailData?.accountName" />
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.ERP_AUDIT_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="合计收款" :value="formatYuan(detailData?.totalPrice)" />
        <wd-cell title="优惠金额" :value="formatYuan(detailData?.discountPrice)" />
        <wd-cell title="实际收款" :value="formatYuan(detailData?.receiptPrice)" />
        <wd-cell title="附件" :value="detailData?.fileUrl ? '查看附件' : ''" :is-link="!!detailData?.fileUrl" @click="handleOpenFile" />
        <wd-cell title="备注" :value="detailData?.remark" />
      </wd-cell-group>

      <!-- 收款明细 -->
      <view v-if="items.length > 0" class="mt-24rpx">
        <view class="px-24rpx py-16rpx text-28rpx text-[#666]">
          收款明细
        </view>
        <view class="px-24rpx">
          <view
            v-for="(item, index) in items"
            :key="index"
            class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          >
            <view class="mb-12rpx text-28rpx text-[#333] font-semibold">
              明细 {{ index + 1 }}
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">销售单据编号：</text>
              <text class="min-w-0 flex-1">{{ item.bizNo }}</text>
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">销售业务类型：</text>
              <text class="min-w-0 flex-1">{{ getBizTypeName(item.bizType) }}</text>
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">应收金额：</text>
              <text class="min-w-0 flex-1">{{ formatYuan(item.totalPrice) }}</text>
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">已收金额：</text>
              <text class="min-w-0 flex-1">{{ formatYuan(item.receiptedPrice) }}</text>
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">本次收款：</text>
              <text class="min-w-0 flex-1">{{ formatYuan(item.receiptPrice) }}</text>
            </view>
            <view v-if="item.remark" class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">备注：</text>
              <text class="min-w-0 flex-1">{{ item.remark }}</text>
            </view>
          </view>
        </view>
      </view>

      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="detailData?.id && (canUpdate || canUpdateStatus || canDelete)" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="canUpdate"
          class="flex-1" type="warning" :disabled="statusLoading || deleting" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="canUpdateStatus"
          class="flex-1" type="primary" :loading="statusLoading" :disabled="deleting" @click="handleUpdateStatus(nextStatus)"
        >
          {{ nextStatus === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批' }}
        </wd-button>
        <wd-button
          v-if="canDelete"
          class="flex-1" type="danger" :loading="deleting" :disabled="statusLoading" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
