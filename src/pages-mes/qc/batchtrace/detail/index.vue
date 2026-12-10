<!-- 批次追溯详情页 -->
<script lang="ts" setup>
import type { MesWmBatchRespVO } from '@/api/mes/wm/batch'

import { onShow } from '@dcloudio/uni-app'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'

import { getBatch } from '@/api/mes/wm/batch'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import BatchTraceList from './modules/batch-trace-list.vue'

const props = defineProps<{
  id?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const detailData = ref<MesWmBatchRespVO>()
const activeTab = ref('forward') // 当前追溯方向

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/qc/batchtrace/index')
}

/** 加载批次追溯详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getBatch(props.id as number)
  } finally {
    toast.close()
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
    <wd-navbar title="批次追溯详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <view class="p-24rpx">
        <wd-cell-group title="批次信息" border>
          <wd-cell title="批次编号" :value="detailData?.code || '-'" />
          <wd-cell title="生产批号" :value="detailData?.lotNumber || '-'" />
          <wd-cell title="质量状态">
            <dict-tag v-if="detailData?.qualityStatus != null" :type="DICT_TYPE.MES_WM_QUALITY_STATUS" :value="detailData.qualityStatus" />
            <text v-else>-</text>
          </wd-cell>
          <wd-cell title="生产日期" :value="formatDateTime(detailData?.produceDate) || '-'" />
          <wd-cell title="有效期" :value="formatDateTime(detailData?.expireDate) || '-'" />
          <wd-cell title="入库日期" :value="formatDateTime(detailData?.receiptDate) || '-'" />
          <wd-cell title="备注" :value="detailData?.remark || '-'" />
        </wd-cell-group>

        <wd-cell-group title="产品物料" border class="mt-24rpx">
          <wd-cell title="物料编码" :value="detailData?.itemCode || '-'" />
          <wd-cell title="物料名称" :value="detailData?.itemName || '-'" />
          <wd-cell title="规格型号" :value="detailData?.itemSpecification || '-'" />
          <wd-cell title="单位" :value="detailData?.unitName || '-'" />
        </wd-cell-group>

        <wd-cell-group title="供应与销售" border class="mt-24rpx">
          <wd-cell title="供应商" :value="`${detailData?.vendorCode || '-'} / ${detailData?.vendorName || '-'}`" />
          <wd-cell title="客户" :value="`${detailData?.clientCode || '-'} / ${detailData?.clientName || '-'}`" />
          <wd-cell title="采购订单编号" :value="detailData?.purchaseOrderCode || '-'" />
          <wd-cell title="销售订单编号" :value="detailData?.salesOrderCode || '-'" />
        </wd-cell-group>

        <wd-cell-group title="生产关联" border class="mt-24rpx">
          <wd-cell title="生产工单" :value="detailData?.workOrderCode || '-'" />
          <wd-cell title="生产任务" :value="detailData?.taskCode || '-'" />
          <wd-cell title="工作站" :value="detailData?.workstationCode || '-'" />
          <wd-cell title="工具" :value="detailData?.toolCode || '-'" />
        </wd-cell-group>

        <view class="mt-24rpx overflow-hidden rounded-12rpx bg-white">
          <wd-tabs v-model="activeTab">
            <wd-tab title="向前追溯" name="forward">
              <view class="p-24rpx">
                <BatchTraceList :batch-code="detailData?.code" direction="forward" />
              </view>
            </wd-tab>
            <wd-tab title="向后追溯" name="backward">
              <view class="p-24rpx">
                <BatchTraceList :batch-code="detailData?.code" direction="backward" />
              </view>
            </wd-tab>
          </wd-tabs>
        </view>
      </view>
      <view class="h-48rpx" />
    </scroll-view>
  </view>
</template>
