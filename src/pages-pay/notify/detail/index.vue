<!-- 回调通知详情页 -->
<script lang="ts" setup>
import type { PayNotifyTaskDetailRespVO } from '@/api/pay/notify'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getNotifyTaskDetail } from '@/api/pay/notify'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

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
const detailData = ref<PayNotifyTaskDetailRespVO>({} as PayNotifyTaskDetailRespVO) // 详情数据

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-pay/notify/index')
}

/** 加载回调通知详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getNotifyTaskDetail(props.id)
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
      title="支付通知详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="任务编号" :value="detailData.id != null ? String(detailData.id) : '-'" />
      <wd-cell title="支付应用" :value="detailData.appName || '-'" />
      <wd-cell title="通知类型">
        <dict-tag v-if="detailData.type != null" :type="DICT_TYPE.PAY_NOTIFY_TYPE" :value="detailData.type" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="关联编号" :value="detailData.dataId != null ? String(detailData.dataId) : '-'" />
      <wd-cell title="通知状态">
        <dict-tag v-if="detailData.status != null" :type="DICT_TYPE.PAY_NOTIFY_STATUS" :value="detailData.status" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="商户订单" :value="detailData.merchantOrderId || '-'" />
      <wd-cell title="商户退款" :value="detailData.merchantRefundId || '-'" />
      <wd-cell title="商户转账" :value="detailData.merchantTransferId || '-'" />
      <wd-cell title="通知次数" :value="detailData.notifyTimes != null ? String(detailData.notifyTimes) : '-'" />
      <wd-cell title="最大通知次数" :value="detailData.maxNotifyTimes != null ? String(detailData.maxNotifyTimes) : '-'" />
      <wd-cell title="最后通知时间" :value="formatDateTime(detailData.lastExecuteTime) || '-'" />
      <wd-cell title="下次通知时间" :value="formatDateTime(detailData.nextNotifyTime) || '-'" />
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime) || '-'" />
      <wd-cell title="更新时间" :value="formatDateTime(detailData.updateTime) || '-'" />
    </wd-cell-group>

    <!-- 回调日志 -->
    <view v-if="detailData.logs?.length" class="mt-24rpx">
      <view class="px-24rpx pb-16rpx text-30rpx text-[#333] font-semibold">
        回调日志
      </view>
      <view
        v-for="log in detailData.logs"
        :key="log.id"
        class="mx-24rpx mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
      >
        <view class="mb-12rpx flex items-center justify-between gap-16rpx">
          <text class="text-28rpx text-[#333] font-semibold">日志编号：{{ log.id }}</text>
          <dict-tag :type="DICT_TYPE.PAY_NOTIFY_STATUS" :value="log.status" />
        </view>
        <view class="mb-12rpx text-28rpx text-[#666]">
          通知次数：{{ log.notifyTimes ?? '-' }}
        </view>
        <view class="mb-12rpx text-28rpx text-[#666]">
          通知时间：{{ formatDateTime(log.createTime) || '-' }}
        </view>
        <view class="break-all text-28rpx text-[#666]">
          响应结果：{{ log.response || '-' }}
        </view>
      </view>
    </view>
  </view>
</template>
