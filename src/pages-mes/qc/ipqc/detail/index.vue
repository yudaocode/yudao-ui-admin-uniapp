<!-- 过程检验单详情页 -->
<script lang="ts" setup>
import type { MesQcIpqcRespVO } from '@/api/mes/qc/ipqc'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { deleteIpqc, finishIpqc, getIpqc } from '@/api/mes/qc/ipqc'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesQcStatusEnum, MesQcTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatDisplayValue } from '@/utils/format'
import { formatDisplayPercent } from '@/utils/number'

import QcLineList from '../../components/qc-line-list.vue'
import IndicatorResultList from '../../indicator-result/components/indicator-result-list.vue'

/** 过程检验单（taskCode、workstationCode 为前端带入或展示字段，后端 VO 未返回） */
type QcIpqc = MesQcIpqcRespVO & { taskCode?: string, workstationCode?: string }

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
const detailData = ref<QcIpqc>()
const deleting = ref(false)
const finishing = ref(false)
const tabType = ref('basic')
const isDraft = computed(() => detailData.value?.status === MesQcStatusEnum.DRAFT)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/qc/ipqc/index')
}

/** 加载过程检验单详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getIpqc(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑过程检验单 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({ url: `/pages-mes/qc/ipqc/form/index?id=${props.id}` })
}

/** 完成过程检验单 */
async function handleFinish() {
  if (!props.id) return
  try {
    await dialog.confirm({
      title: '完成确认',
      msg: '确定要完成该过程检验单吗？完成后将不能修改。',
    })
  } catch {
    return
  }
  finishing.value = true
  try {
    // 发起完成
    await finishIpqc(props.id as number)
    toast.success('完成成功')
    // 通知列表刷新并重新加载详情
    uni.$emit('mes:qc:ipqc:reload')
    await getDetail()
  } finally {
    finishing.value = false
  }
}

/** 删除过程检验单 */
async function handleDelete() {
  if (!props.id || !detailData.value) return
  try {
    await dialog.confirm({
      title: '删除确认',
      msg: `确定要删除过程检验单「${detailData.value.code}」吗？删除后将无法恢复。`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteIpqc(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:qc:ipqc:reload')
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
    <wd-navbar title="过程检验单详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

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
          <wd-cell title="检验类型">
            <dict-tag v-if="detailData?.type != null" :type="DICT_TYPE.MES_IPQC_TYPE" :value="detailData.type" />
            <text v-else>-</text>
          </wd-cell>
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

        <wd-cell-group title="生产关联" border class="mt-24rpx">
          <wd-cell title="生产工单" :value="`${detailData?.workOrderCode || '-'} / ${detailData?.workOrderName || '-'}`" />
          <wd-cell title="生产任务" :value="detailData?.taskCode || (detailData?.taskId != null ? String(detailData.taskId) : '-')" />
          <wd-cell title="工位" :value="`${detailData?.workstationCode || '-'} / ${detailData?.workstationName || '-'}`" />
          <wd-cell title="工序" :value="detailData?.processName || '-'" />
        </wd-cell-group>

        <wd-cell-group title="产品物料" border class="mt-24rpx">
          <wd-cell title="物料编码" :value="detailData?.itemCode || '-'" />
          <wd-cell title="物料名称" :value="detailData?.itemName || '-'" />
          <wd-cell title="规格型号" :value="detailData?.itemSpecification || '-'" />
          <wd-cell title="单位" :value="detailData?.unitName || '-'" />
        </wd-cell-group>

        <wd-cell-group title="检测情况" border class="mt-24rpx">
          <wd-cell title="检测数量" :value="formatDisplayValue(detailData?.checkQuantity)" />
          <wd-cell title="合格数量" :value="formatDisplayValue(detailData?.qualifiedQuantity)" />
          <wd-cell title="不合格数量" :value="formatDisplayValue(detailData?.unqualifiedQuantity)" />
          <wd-cell title="检测日期" :value="formatDateTime(detailData?.inspectDate) || '-'" />
          <wd-cell title="检测人员" :value="detailData?.inspectorNickname || '-'" />
        </wd-cell-group>

        <wd-cell-group title="废品与缺陷" border class="mt-24rpx">
          <wd-cell title="工废数量" :value="formatDisplayValue(detailData?.laborScrapQuantity)" />
          <wd-cell title="料废数量" :value="formatDisplayValue(detailData?.materialScrapQuantity)" />
          <wd-cell title="其他废品数量" :value="formatDisplayValue(detailData?.otherScrapQuantity)" />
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
      <QcLineList :order-id="detailData.id" :qc-type="MesQcTypeEnum.IPQC" readonly :show-title="false" />
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 检测结果 -->
    <scroll-view v-if="tabType === 'results' && detailData?.id" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <IndicatorResultList :qc-id="detailData.id" :qc-type="MesQcTypeEnum.IPQC" readonly :show-title="false" />
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view
      v-if="tabType === 'basic' && detailData && isDraft && (hasAccessByCodes(['mes:qc-ipqc:update']) || hasAccessByCodes(['mes:qc-ipqc:finish']) || hasAccessByCodes(['mes:qc-ipqc:delete']))"
      class="yd-detail-footer"
    >
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['mes:qc-ipqc:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:qc-ipqc:finish'])" class="flex-1" type="success" :loading="finishing" @click="handleFinish">
          完成
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:qc-ipqc:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
