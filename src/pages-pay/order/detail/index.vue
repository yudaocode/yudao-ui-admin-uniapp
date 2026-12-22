<!-- 支付订单详情页 -->
<script lang="ts" setup>
import type { PayOrderDetailsRespVO } from '@/api/pay/order'

import { onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getOrderDetail } from '@/api/pay/order'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatDisplayMoney, formatDisplayPercent } from '@/utils/number'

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
const detailData = ref<Partial<PayOrderDetailsRespVO>>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-pay/order/index')
}

/** 加载支付订单详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  let data: PayOrderDetailsRespVO | null
  try {
    toast.loading('加载中...')
    data = await getOrderDetail(props.id)
  } finally {
    toast.close()
  }
  if (!data) {
    toast.warning('记录不存在或已删除')
    return delay(handleBack)
  }
  detailData.value = data
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="支付订单详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="商户单号" :value="detailData.merchantOrderId" />
      <wd-cell title="支付单号" :value="detailData.no" />
      <wd-cell title="应用编号" :value="detailData.appId" />
      <wd-cell title="应用名称" :value="detailData.appName" />
      <wd-cell title="支付状态">
        <dict-tag :type="DICT_TYPE.PAY_ORDER_STATUS" :value="detailData.status" />
      </wd-cell>
      <wd-cell title="支付金额" :value="formatDisplayMoney(detailData.price)" />
      <wd-cell title="手续费" :value="formatDisplayMoney(detailData.channelFeePrice)" />
      <wd-cell title="手续费比例" :value="formatDisplayPercent(detailData.channelFeeRate)" />
      <wd-cell title="商品标题" :value="detailData.subject" />
      <wd-cell title="商品描述" :value="detailData.body" />
      <wd-cell title="支付渠道">
        <dict-tag v-if="detailData.channelCode" :type="DICT_TYPE.PAY_CHANNEL_CODE" :value="detailData.channelCode" />
      </wd-cell>
      <wd-cell title="渠道单号" :value="detailData.channelOrderNo" />
      <wd-cell title="渠道用户" :value="detailData.channelUserId" />
      <wd-cell title="支付 IP" :value="detailData.userIp" />
      <wd-cell title="退款金额" :value="formatDisplayMoney(detailData.refundPrice)" />
      <wd-cell title="支付时间" :value="formatDateTime(detailData.successTime)" />
      <wd-cell title="失效时间" :value="formatDateTime(detailData.expireTime)" />
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime)" />
      <wd-cell title="更新时间" :value="formatDateTime(detailData.updateTime)" />
      <wd-cell title="通知地址">
        <text class="break-all text-right text-[#333]">{{ detailData.notifyUrl }}</text>
      </wd-cell>
      <wd-cell title="回调内容">
        <text class="break-all text-right text-[#333]">{{ detailData.extension?.channelNotifyData }}</text>
      </wd-cell>
    </wd-cell-group>
  </view>
</template>
