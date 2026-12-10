<!-- 生产排产详情页 -->
<script lang="ts" setup>
import type { MesProRouteProcessRespVO } from '@/api/mes/pro/route/process'
import type { MesProWorkOrderRespVO } from '@/api/mes/pro/work-order'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { getRouteProcessListByProduct } from '@/api/mes/pro/route/process'
import { finishWorkOrder, getWorkOrder } from '@/api/mes/pro/work-order'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesProWorkOrderSourceTypeEnum, MesProWorkOrderStatusEnum, MesProWorkOrderTypeEnum } from '@/utils/constants'
import { formatDate } from '@/utils/date'

import ProcessTaskList from './modules/process-task-list.vue'

const props = defineProps<{
  id?: number | string
  mode?: 'schedule' | 'detail' | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const dialog = useDialog()
const toast = useToast()
const { hasAccessByCodes } = useAccess()
const loading = ref(false)
const finishing = ref(false) // 完成工单状态
const detailData = ref<MesProWorkOrderRespVO>()
const routeProcessList = ref<MesProRouteProcessRespVO[]>([])
const currentRouteId = ref(0)
const routeMode = computed(() => props.mode)
const isReadonly = computed(() => routeMode.value !== 'schedule')
const pageTitle = computed(() => isReadonly.value ? '排产详情' : '生产排产')
const canSchedule = computed(() =>
  isReadonly.value
  && hasAccessByCodes(['mes:pro-task:create'])
  && detailData.value?.status === MesProWorkOrderStatusEnum.CONFIRMED,
)
const canFinish = computed(() =>
  detailData.value?.status === MesProWorkOrderStatusEnum.CONFIRMED
  && hasAccessByCodes(['mes:pro-work-order:update']),
)
const clientText = computed(() => {
  if (!detailData.value?.clientName && !detailData.value?.clientCode) {
    return '-'
  }
  return `${detailData.value.clientCode || '-'} / ${detailData.value.clientName || '-'}`
})

const vendorText = computed(() => {
  if (!detailData.value?.vendorName && !detailData.value?.vendorCode) {
    return '-'
  }
  return `${detailData.value.vendorCode || '-'} / ${detailData.value.vendorName || '-'}`
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/pro/task/index')
}

/** 加载工单与工艺路线 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    loading.value = true
    try {
      detailData.value = await getWorkOrder(props.id as number)
      routeProcessList.value = []
      currentRouteId.value = 0
      // 如果工单有产品编号，则加载该产品的工艺路线工序列表
      if (detailData.value.productId) {
        const processes = await getRouteProcessListByProduct(detailData.value.productId)
        const sorted = [...processes].sort((a, b) => a.sort - b.sort)
        routeProcessList.value = sorted
        currentRouteId.value = sorted[0]?.routeId || 0
      }
    } finally {
      loading.value = false
    }
  } finally {
    toast.close()
  }
}

/** 任务变更后刷新工单 */
async function handleTaskReload() {
  uni.$emit('mes:pro:task:reload')
  await getDetail()
}

/** 进入排产 */
function handleSchedule() {
  if (!props.id) return
  uni.redirectTo({ url: `/pages-mes/pro/task/detail/index?id=${props.id}&mode=schedule` })
}

/** 完成工单 */
async function handleFinish() {
  if (!detailData.value?.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认要完成该工单吗？完成后工单下所有任务将标记为已完成。',
    })
  } catch {
    return
  }
  finishing.value = true
  try {
    // 发起完成
    await finishWorkOrder(detailData.value.id)
    toast.success('工单已完成')
    // 通知列表刷新并返回
    uni.$emit('mes:pro:task:reload')
    delay(handleBack)
  } finally {
    finishing.value = false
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
    <wd-navbar :title="pageTitle" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="工单编码" :value="detailData?.code || '-'" />
        <wd-cell title="工单名称" :value="detailData?.name || '-'" />
        <wd-cell title="工单状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_PRO_WORK_ORDER_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="工单来源">
          <dict-tag v-if="detailData?.orderSourceType != null" :type="DICT_TYPE.MES_PRO_WORK_ORDER_SOURCE_TYPE" :value="detailData.orderSourceType" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell v-if="detailData?.orderSourceType === MesProWorkOrderSourceTypeEnum.ORDER" title="来源单据" :value="detailData?.orderSourceCode || '-'" />
        <wd-cell title="产品编码" :value="detailData?.productCode || '-'" />
        <wd-cell title="产品名称" :value="detailData?.productName || '-'" />
        <wd-cell title="规格型号" :value="detailData?.productSpecification || '-'" />
        <wd-cell title="单位" :value="detailData?.unitMeasureName || '-'" />
        <wd-cell title="工单数量" :value="detailData?.quantity ?? '-'" />
        <wd-cell title="已排产数量" :value="detailData?.quantityScheduled ?? 0" />
        <wd-cell title="已生产数量" :value="detailData?.quantityProduced ?? 0" />
        <wd-cell title="客户" :value="clientText" />
        <wd-cell
          v-if="detailData?.type === MesProWorkOrderTypeEnum.OUTSOURCE || detailData?.type === MesProWorkOrderTypeEnum.PURCHASE"
          title="供应商"
          :value="vendorText"
        />
        <wd-cell title="需求日期" :value="formatDate(detailData?.requestDate) || '-'" />
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
      </wd-cell-group>

      <view v-if="routeProcessList.length === 0 && !loading" class="mx-24rpx mt-24rpx rounded-12rpx bg-[#fff7e6] p-24rpx text-26rpx text-[#8a5a00]">
        当前产品未配置工艺路线，需先在工艺路线中维护产品工序后才能排产。
      </view>

      <ProcessTaskList
        v-for="process in routeProcessList"
        :key="process.processId"
        :work-order-id="detailData?.id || 0"
        :route-id="currentRouteId"
        :item-id="detailData?.productId || 0"
        :process="process"
        :readonly="isReadonly"
        @reload="handleTaskReload"
      />
      <view class="h-180rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="detailData?.id && (canSchedule || canFinish)" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="canSchedule" class="flex-1" type="primary" @click="handleSchedule">
          排产
        </wd-button>
        <wd-button v-if="canFinish" class="flex-1" type="success" :loading="finishing" @click="handleFinish">
          完成工单
        </wd-button>
      </view>
    </view>
  </view>
</template>
