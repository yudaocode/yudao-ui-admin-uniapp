<!-- 退款订单详情页 -->
<script lang="ts" setup>
import type { PayRefundDetailsRespVO } from '@/api/pay/refund'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getRefund } from '@/api/pay/refund'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatDisplayMoney } from '@/utils/format'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const detailData = ref<PayRefundDetailsRespVO>({} as PayRefundDetailsRespVO) // 详情数据

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-pay/refund/index')
}

/** 加载退款订单详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getRefund(props.id)
  } finally {
    toast.close()
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="退款订单详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="退款单号" :value="detailData.no || '-'" />
      <wd-cell title="商户退款单号" :value="detailData.merchantRefundId || '-'" />
      <wd-cell title="商户支付单号" :value="detailData.merchantOrderId || '-'" />
      <wd-cell title="支付应用" :value="detailData.appName || '-'" />
      <wd-cell title="退款状态">
        <dict-tag v-if="detailData.status != null" :type="DICT_TYPE.PAY_REFUND_STATUS" :value="detailData.status" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="支付金额" :value="formatDisplayMoney(detailData.payPrice)" />
      <wd-cell title="退款金额" :value="formatDisplayMoney(detailData.refundPrice)" />
      <wd-cell title="退款渠道">
        <dict-tag v-if="detailData.channelCode" :type="DICT_TYPE.PAY_CHANNEL_CODE" :value="detailData.channelCode" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="退款原因" :value="detailData.reason || '-'" />
      <wd-cell title="退款 IP" :value="detailData.userIp || '-'" />
      <wd-cell title="渠道支付单号" :value="detailData.channelOrderNo || '-'" />
      <wd-cell title="渠道退款单号" :value="detailData.channelRefundNo || '-'" />
      <wd-cell title="渠道错误码" :value="detailData.channelErrorCode || '-'" />
      <wd-cell title="渠道错误信息" :value="detailData.channelErrorMsg || '-'" />
      <wd-cell title="成功时间" :value="formatDateTime(detailData.successTime) || '-'" />
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime) || '-'" />
      <wd-cell title="通知地址">
        <text class="break-all text-right text-[#333]">{{ detailData.notifyUrl || '-' }}</text>
      </wd-cell>
      <wd-cell title="回调内容">
        <text class="break-all text-right text-[#333]">{{ detailData.channelNotifyData || '-' }}</text>
      </wd-cell>
    </wd-cell-group>
  </view>
</template>
