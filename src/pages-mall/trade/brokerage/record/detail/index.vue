<!-- 佣金记录详情页 -->
<script lang="ts" setup>
import type { BrokerageRecordRespVO } from '@/api/mall/trade/brokerage/record'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getBrokerageRecord } from '@/api/mall/trade/brokerage/record'
import { formatDisplayMoney } from '@/utils/format'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const detailData = ref<BrokerageRecordRespVO>({} as BrokerageRecordRespVO)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/trade/brokerage/record/index')
}

/** 加载详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getBrokerageRecord(props.id)
  } finally {
    toast.close()
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="佣金记录详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="用户编号" :value="detailData.userId != null ? String(detailData.userId) : '-'" />
      <wd-cell title="用户昵称" :value="detailData.userNickname || '-'" />
      <wd-cell title="业务类型">
        <dict-tag v-if="detailData.bizType != null" :type="DICT_TYPE.BROKERAGE_RECORD_BIZ_TYPE" :value="detailData.bizType" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="业务编号" :value="detailData.bizId != null ? String(detailData.bizId) : '-'" />
      <wd-cell title="标题" :value="detailData.title || '-'" />
      <wd-cell title="说明" :value="detailData.description || '-'" />
      <wd-cell title="来源用户" :value="detailData.sourceUserNickname || '-'" />
      <wd-cell title="佣金金额" :value="formatDisplayMoney(detailData.price)" />
      <wd-cell title="当前佣金" :value="formatDisplayMoney(detailData.totalPrice)" />
      <wd-cell title="状态">
        <dict-tag v-if="detailData.status != null" :type="DICT_TYPE.BROKERAGE_RECORD_STATUS" :value="detailData.status" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="冻结天数" :value="detailData.frozenDays != null ? String(detailData.frozenDays) : '-'" />
      <wd-cell title="解冻时间" :value="formatDateTime(detailData.unfreezeTime) || '-'" />
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime) || '-'" />
    </wd-cell-group>
  </view>
</template>
