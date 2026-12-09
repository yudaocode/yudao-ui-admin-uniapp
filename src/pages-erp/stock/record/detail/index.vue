<!-- 库存明细详情页 -->
<script lang="ts" setup>
import type { ErpStockRecordRespVO } from '@/api/erp/stock/record'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getStockRecord } from '@/api/erp/stock/record'
import { buildErpDocumentDetail } from '@/pages-erp/utils/erp'
import { formatCount } from '@/pages-erp/utils/format'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{ id?: number }>()
definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const detailData = ref<ErpStockRecordRespVO>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-erp/stock/record/index')
}

/** 加载库存明细详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await buildErpDocumentDetail(await getStockRecord(props.id), 'stock-record') as ErpStockRecordRespVO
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
    <wd-navbar title="库存明细详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="产品名称" :value="detailData?.productName || '-'" />
        <wd-cell title="产品分类" :value="detailData?.categoryName || '-'" />
        <wd-cell title="产品单位" :value="detailData?.unitName || '-'" />
        <wd-cell title="仓库" :value="detailData?.warehouseName || '-'" />
        <wd-cell title="业务类型">
          <dict-tag :type="DICT_TYPE.ERP_STOCK_RECORD_BIZ_TYPE" :value="detailData?.bizType" />
        </wd-cell>
        <wd-cell title="业务单号" :value="detailData?.bizNo || '-'" />
        <wd-cell title="出入库日期" :value="formatDateTime(detailData?.createTime) || '-'" />
        <wd-cell title="出入库数量" :value="formatCount(detailData?.count)" />
        <wd-cell title="库存量" :value="formatCount(detailData?.totalCount)" />
        <wd-cell title="操作人" :value="detailData?.creatorName || '-'" />
        <wd-cell title="业务编号" :value="detailData?.bizId ?? '-'" />
        <wd-cell title="业务项编号" :value="detailData?.bizItemId ?? '-'" />
      </wd-cell-group>
    </scroll-view>
  </view>
</template>
