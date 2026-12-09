<!-- 会员钱包详情页 -->
<script lang="ts" setup>
import type { PayWalletRespVO } from '@/api/pay/wallet/balance'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getWallet } from '@/api/pay/wallet/balance'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatDisplayMoney } from '@/utils/format'

const props = defineProps<{
  id?: number | any
  userId?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const detailData = ref<PayWalletRespVO>({} as PayWalletRespVO) // 详情数据

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-pay/wallet/balance/index')
}

/** 加载会员钱包详情 */
async function getDetail() {
  if (!props.userId) return
  try {
    toast.loading('加载中...')
    detailData.value = await getWallet({ userId: props.userId })
  } finally {
    toast.close()
  }
}

/** 查看钱包流水 */
function handleTransaction() {
  const walletId = detailData.value.id ?? props.id
  if (!walletId) {
    return
  }
  uni.navigateTo({ url: `/pages-pay/wallet/transaction/index?walletId=${walletId}` })
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="钱包余额详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="钱包编号" :value="detailData.id != null ? String(detailData.id) : '-'" />
      <wd-cell title="用户编号" :value="detailData.userId != null ? String(detailData.userId) : '-'" />
      <wd-cell title="用户类型">
        <dict-tag v-if="detailData.userType != null" :type="DICT_TYPE.USER_TYPE" :value="detailData.userType" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="余额" :value="formatDisplayMoney(detailData.balance)" />
      <wd-cell title="累计充值" :value="formatDisplayMoney(detailData.totalRecharge)" />
      <wd-cell title="累计支出" :value="formatDisplayMoney(detailData.totalExpense)" />
      <wd-cell title="冻结金额" :value="formatDisplayMoney(detailData.freezePrice)" />
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime) || '-'" />
    </wd-cell-group>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="primary" @click="handleTransaction">
          查看流水
        </wd-button>
      </view>
    </view>
  </view>
</template>
