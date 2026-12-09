<!-- 转账单详情页 -->
<script lang="ts" setup>
import type { PayTransferRespVO } from '@/api/pay/transfer'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getTransfer } from '@/api/pay/transfer'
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
const detailData = ref<PayTransferRespVO>({} as PayTransferRespVO) // 详情数据

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-pay/transfer/index')
}

/** 加载转账单详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getTransfer(props.id)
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
      title="转账单详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="转账单号" :value="detailData.no || '-'" />
      <wd-cell title="商户单号" :value="detailData.merchantTransferId || '-'" />
      <wd-cell title="支付应用" :value="detailData.appName || '-'" />
      <wd-cell title="转账状态">
        <dict-tag v-if="detailData.status != null" :type="DICT_TYPE.PAY_TRANSFER_STATUS" :value="detailData.status" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="转账金额" :value="formatDisplayMoney(detailData.price)" />
      <wd-cell title="转账标题" :value="detailData.subject || '-'" />
      <wd-cell title="转账渠道">
        <dict-tag v-if="detailData.channelCode" :type="DICT_TYPE.PAY_CHANNEL_CODE" :value="detailData.channelCode" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="收款人姓名" :value="detailData.userName || '-'" />
      <wd-cell title="收款人账号">
        <text class="break-all text-right text-[#333]">{{ detailData.userAccount || '-' }}</text>
      </wd-cell>
      <wd-cell title="渠道单号" :value="detailData.channelTransferNo || '-'" />
      <wd-cell title="渠道错误码" :value="detailData.channelErrorCode || '-'" />
      <wd-cell title="渠道错误信息" :value="detailData.channelErrorMsg || '-'" />
      <wd-cell title="成功时间" :value="formatDateTime(detailData.successTime) || '-'" />
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime) || '-'" />
      <wd-cell title="转账 IP" :value="detailData.userIp || '-'" />
      <wd-cell title="通知地址">
        <text class="break-all text-right text-[#333]">{{ detailData.notifyUrl || '-' }}</text>
      </wd-cell>
      <wd-cell title="回调内容">
        <text class="break-all text-right text-[#333]">{{ detailData.channelNotifyData || '-' }}</text>
      </wd-cell>
    </wd-cell-group>
  </view>
</template>
