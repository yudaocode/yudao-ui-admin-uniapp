<!-- 销售退货详情页 -->
<script lang="ts" setup>
import type { ErpSaleReturnRespVO } from '@/api/erp/sale/return'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteSaleReturn, getSaleReturn, updateSaleReturnStatus } from '@/api/erp/sale/return'
import { useAccess } from '@/hooks/useAccess'
import { buildErpDocumentDetail } from '@/pages-erp/utils'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, ErpAuditStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { openAttachment } from '@/utils/download'
import { parseId } from '@/utils/id'
import { formatCount, formatPercent, formatYuan } from '@/utils/number'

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
const detailData = ref<ErpSaleReturnRespVO & Record<string, any>>() // 详情数据（含 buildErpDocumentDetail 补全的展示名）
const deleting = ref(false)
const statusLoading = ref(false) // 审批状态修改中
const items = computed<Record<string, any>[]>(() => Array.isArray(detailData.value?.items) ? detailData.value.items : [])
const unrefundedPrice = computed(() => Number(detailData.value?.totalPrice || 0) - Number(detailData.value?.refundPrice || 0))
const canUpdate = computed(() => detailData.value?.status !== ErpAuditStatusEnum.AUDITED && hasAccessByCodes(['erp:sale-return:update']))
const canDelete = computed(() => detailData.value?.status !== ErpAuditStatusEnum.AUDITED && hasAccessByCodes(['erp:sale-return:delete']))
const canUpdateStatus = computed(() => hasAccessByCodes(['erp:sale-return:update-status']) && (detailData.value?.status === ErpAuditStatusEnum.UNAUDITED || detailData.value?.status === ErpAuditStatusEnum.AUDITED))
const nextStatus = computed(() => detailData.value?.status === ErpAuditStatusEnum.UNAUDITED ? ErpAuditStatusEnum.AUDITED : ErpAuditStatusEnum.UNAUDITED)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-erp/sale/return/index')
}

/** 加载销售退货详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await buildErpDocumentDetail(await getSaleReturn(id), 'sale-return')
  } finally {
    toast.close()
  }
}

/** 编辑销售退货 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-erp/sale/return/form/index?id=${id}` })
}

/** 打开附件 */
function handleOpenFile() {
  if (detailData.value?.fileUrl) {
    openAttachment(detailData.value.fileUrl)
  }
}

/** 删除销售退货 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id || deleting.value || statusLoading.value) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该销售退货吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteSaleReturn([id])
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('erp:sale-return:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 审批或反审批销售退货 */
async function handleUpdateStatus(status: number) {
  const id = parseId(props.id)
  if (!id || statusLoading.value || deleting.value) {
    return
  }
  const actionName = status === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批'
  try {
    await dialog.confirm({ title: '提示', msg: `确定要${actionName}该销售退货吗？` })
  } catch {
    return
  }
  statusLoading.value = true
  try {
    await updateSaleReturnStatus(id, status)
    toast.success(`${actionName}成功`)
    uni.$emit('erp:sale-return:reload')
    await getDetail()
  } finally {
    statusLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('erp:sale-return:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('erp:sale-return:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar title="销售退货详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="退货单号" :value="detailData?.no" />
        <wd-cell title="客户" :value="detailData?.customerName" />
        <wd-cell title="退货时间" :value="formatDateTime(detailData?.returnTime)" />
        <wd-cell title="关联订单" :value="detailData?.orderNo" />
        <wd-cell title="创建人" :value="detailData?.creatorName" />
        <wd-cell title="销售人员" :value="detailData?.saleUserName" />
        <wd-cell title="审核状态">
          <dict-tag :type="DICT_TYPE.ERP_AUDIT_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="总数量" :value="formatCount(detailData?.totalCount)" />
        <wd-cell title="优惠率(%)" :value="formatPercent(detailData?.discountPercent)" />
        <wd-cell title="退款优惠" :value="formatYuan(detailData?.discountPrice)" />
        <wd-cell title="其它费用" :value="formatYuan(detailData?.otherPrice)" />
        <wd-cell title="应退金额" :value="formatYuan(detailData?.totalPrice)" />
        <wd-cell title="已退金额" :value="formatYuan(detailData?.refundPrice)" />
        <wd-cell title="未退金额" :value="formatYuan(unrefundedPrice)" />
        <wd-cell title="结算账户" :value="detailData?.accountName" />
        <wd-cell title="附件" :value="detailData?.fileUrl ? '查看附件' : ''" :is-link="!!detailData?.fileUrl" @click="handleOpenFile" />
        <wd-cell title="备注" :value="detailData?.remark" />
      </wd-cell-group>

      <!-- 退货明细 -->
      <view v-if="items.length > 0" class="mt-24rpx">
        <view class="px-24rpx py-16rpx text-28rpx text-[#666]">
          退货产品清单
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
              <text class="mr-8rpx shrink-0 text-[#999]">仓库：</text>
              <text class="min-w-0 flex-1">{{ item.warehouseName }}</text>
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">产品：</text>
              <text class="min-w-0 flex-1">{{ item.productName }}</text>
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">条码：</text>
              <text class="min-w-0 flex-1">{{ item.productBarCode }}</text>
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">单位：</text>
              <text class="min-w-0 flex-1">{{ item.productUnitName }}</text>
            </view>
            <view v-if="item.outCount != null" class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">已出库：</text>
              <text class="min-w-0 flex-1">{{ formatCount(item.outCount) }}</text>
            </view>
            <view v-if="item.returnCount != null" class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">已退货：</text>
              <text class="min-w-0 flex-1">{{ formatCount(item.returnCount) }}</text>
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">数量：</text>
              <text class="min-w-0 flex-1">{{ formatCount(item.count) }}</text>
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">产品单价：</text>
              <text class="min-w-0 flex-1">{{ formatYuan(item.productPrice) }}</text>
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">金额：</text>
              <text class="min-w-0 flex-1">{{ formatYuan(item.totalProductPrice) }}</text>
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">税率：</text>
              <text class="min-w-0 flex-1">{{ formatPercent(item.taxPercent) }}</text>
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">税额：</text>
              <text class="min-w-0 flex-1">{{ formatYuan(item.taxPrice) }}</text>
            </view>
            <view class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">含税金额：</text>
              <text class="min-w-0 flex-1">{{ formatYuan(item.totalPrice) }}</text>
            </view>
            <view v-if="item.remark" class="mb-10rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">备注：</text>
              <text class="min-w-0 flex-1">{{ item.remark }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 底部留白：避免内容被固定操作栏遮挡 -->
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
