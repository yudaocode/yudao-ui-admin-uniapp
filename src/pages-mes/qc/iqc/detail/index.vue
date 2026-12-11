<!-- 来料检验单详情页 -->
<script lang="ts" setup>
import type { MesQcIqcRespVO } from '@/api/mes/qc/iqc'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { deleteIqc, finishIqc, getIqc } from '@/api/mes/qc/iqc'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesQcStatusEnum, MesQcTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatDisplayPercent, formatDisplayValue } from '@/utils/format'

import QcLineList from '../../components/qc-line-list.vue'
import IndicatorResultList from '../../indicator-result/components/indicator-result-list.vue'

const props = defineProps<{
  id?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<MesQcIqcRespVO>()
const deleting = ref(false)
const finishing = ref(false)
const tabType = ref('basic')

const isDraft = computed(() => detailData.value?.status === MesQcStatusEnum.DRAFT)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/qc/iqc/index')
}

/** 加载来料检验单详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getIqc(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑来料检验单 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({ url: `/pages-mes/qc/iqc/form/index?id=${props.id}` })
}

/** 完成来料检验单 */
async function handleFinish() {
  if (!props.id) return
  try {
    await dialog.confirm({
      title: '完成确认',
      msg: '确定要完成该来料检验单吗？完成后将不能修改。',
    })
  } catch {
    return
  }
  finishing.value = true
  try {
    // 发起完成
    await finishIqc(props.id as number)
    toast.success('完成成功')
    // 通知列表刷新并重新加载详情
    uni.$emit('mes:qc:iqc:reload')
    await getDetail()
  } finally {
    finishing.value = false
  }
}

/** 删除来料检验单 */
async function handleDelete() {
  if (!props.id || !detailData.value) return
  try {
    await dialog.confirm({
      title: '删除确认',
      msg: `确定要删除来料检验单「${detailData.value.code}」吗？删除后将无法恢复。`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteIqc(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:qc:iqc:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="来料检验单详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- Tab 切换 -->
    <view class="bg-white">
      <wd-tabs v-model="tabType" shrink>
        <wd-tab title="基本信息" name="basic" />
        <wd-tab title="检验项" name="lines" />
        <wd-tab title="检测结果" name="results" />
      </wd-tabs>
    </view>

    <!-- 基本信息 -->
    <scroll-view v-if="tabType === 'basic'" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <view class="p-24rpx">
        <wd-cell-group border>
          <wd-cell title="检验单编号" :value="detailData?.code || '-'" />
          <wd-cell title="检验单名称" :value="detailData?.name || '-'" />
          <wd-cell title="单据状态">
            <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_ORDER_STATUS" :value="detailData.status" />
            <text v-else>-</text>
          </wd-cell>
          <wd-cell title="检测结果">
            <dict-tag v-if="detailData?.checkResult != null" :type="DICT_TYPE.MES_QC_CHECK_RESULT" :value="detailData.checkResult" />
            <text v-else>-</text>
          </wd-cell>
          <wd-cell title="备注" :value="detailData?.remark || '-'" />
        </wd-cell-group>

        <wd-cell-group title="来源单据" border class="mt-24rpx">
          <wd-cell title="来源单据类型">
            <dict-tag v-if="detailData?.sourceDocType != null" :type="DICT_TYPE.MES_QC_SOURCE_DOC_TYPE" :value="detailData.sourceDocType" />
            <text v-else>-</text>
          </wd-cell>
          <wd-cell title="来源单据编号" :value="detailData?.sourceDocCode || '-'" />
          <wd-cell title="来源单据 ID" :value="detailData?.sourceDocId != null ? String(detailData.sourceDocId) : '-'" />
          <wd-cell title="来源行 ID" :value="detailData?.sourceLineId != null ? String(detailData.sourceLineId) : '-'" />
        </wd-cell-group>

        <wd-cell-group title="供应商与物料" border class="mt-24rpx">
          <wd-cell title="供应商" :value="detailData?.vendorNickname || '-'" />
          <wd-cell title="供应商批次" :value="detailData?.vendorBatch || '-'" />
          <wd-cell title="物料编码" :value="detailData?.itemCode || '-'" />
          <wd-cell title="物料名称" :value="detailData?.itemName || '-'" />
          <wd-cell title="规格型号" :value="detailData?.itemSpecification || '-'" />
          <wd-cell title="单位" :value="detailData?.unitName || '-'" />
        </wd-cell-group>

        <wd-cell-group title="检测情况" border class="mt-24rpx">
          <wd-cell title="接收数量" :value="formatDisplayValue(detailData?.receivedQuantity)" />
          <wd-cell title="检测数量" :value="formatDisplayValue(detailData?.checkQuantity)" />
          <wd-cell title="合格数量" :value="formatDisplayValue(detailData?.qualifiedQuantity)" />
          <wd-cell title="不合格数量" :value="formatDisplayValue(detailData?.unqualifiedQuantity)" />
          <wd-cell title="来料日期" :value="formatDateTime(detailData?.receiveDate) || '-'" />
          <wd-cell title="检测日期" :value="formatDateTime(detailData?.inspectDate) || '-'" />
          <wd-cell title="检测人员" :value="detailData?.inspectorNickname || '-'" />
        </wd-cell-group>

        <wd-cell-group title="缺陷情况" border class="mt-24rpx">
          <wd-cell title="致命缺陷数" :value="formatDisplayValue(detailData?.criticalQuantity)" />
          <wd-cell title="严重缺陷数" :value="formatDisplayValue(detailData?.majorQuantity)" />
          <wd-cell title="轻微缺陷数" :value="formatDisplayValue(detailData?.minorQuantity)" />
          <wd-cell title="致命缺陷率" :value="formatDisplayPercent(detailData?.criticalRate)" />
          <wd-cell title="严重缺陷率" :value="formatDisplayPercent(detailData?.majorRate)" />
          <wd-cell title="轻微缺陷率" :value="formatDisplayPercent(detailData?.minorRate)" />
        </wd-cell-group>
      </view>
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 检验项 -->
    <scroll-view v-if="tabType === 'lines' && detailData?.id" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <QcLineList :order-id="detailData.id" :qc-type="MesQcTypeEnum.IQC" readonly :show-title="false" />
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 检测结果 -->
    <scroll-view v-if="tabType === 'results' && detailData?.id" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <IndicatorResultList :qc-id="detailData.id" :qc-type="MesQcTypeEnum.IQC" readonly :show-title="false" />
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view
      v-if="tabType === 'basic' && detailData && isDraft && (hasAccessByCodes(['mes:qc-iqc:update']) || hasAccessByCodes(['mes:qc-iqc:finish']) || hasAccessByCodes(['mes:qc-iqc:delete']))"
      class="yd-detail-footer"
    >
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['mes:qc-iqc:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:qc-iqc:finish'])" class="flex-1" type="success" :loading="finishing" @click="handleFinish">
          完成
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:qc-iqc:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
