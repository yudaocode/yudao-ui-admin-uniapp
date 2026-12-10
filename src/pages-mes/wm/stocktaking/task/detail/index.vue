<!-- 盘点任务详情页 -->
<script lang="ts" setup>
import type { MesWmStockTakingTaskRespVO } from '@/api/mes/wm/stocktaking/task'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import {
  cancelStockTaking,
  deleteStockTaking,
  getStockTaking,
  submitStockTaking,
} from '@/api/mes/wm/stocktaking/task'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesWmStockTakingTaskStatusEnum } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'

import TaskLinePreview from './modules/task-line-preview.vue'
import TaskResultPreview from './modules/task-result-preview.vue'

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
const currentId = computed(() => props.id ? props.id as number : undefined) // 当前详情编号
const detailData = ref<MesWmStockTakingTaskRespVO>()
const deleting = ref(false)
const tabType = ref('basic')

const isPrepare = computed(() => detailData.value?.status === MesWmStockTakingTaskStatusEnum.PREPARE)
const isApproving = computed(() => detailData.value?.status === MesWmStockTakingTaskStatusEnum.APPROVING)
const canUpdate = computed(() => hasAccessByCodes(['mes:wm-stock-taking-task:update']) && isPrepare.value)
const canSubmit = computed(() => hasAccessByCodes(['mes:wm-stock-taking-task:update']) && isPrepare.value)
const canExecute = computed(() => hasAccessByCodes(['mes:wm-stock-taking-task:finish']) && isApproving.value)
const canCancel = computed(() => hasAccessByCodes(['mes:wm-stock-taking-task:update']) && isApproving.value)
const canDelete = computed(() => hasAccessByCodes(['mes:wm-stock-taking-task:delete']) && isPrepare.value)
const hasFooterActions = computed(() => {
  return canUpdate.value || canSubmit.value || canExecute.value || canCancel.value || canDelete.value
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/stocktaking/task/index')
}

/** 盘点方案展示 */
function getPlanText() {
  if (!detailData.value) {
    return '-'
  }
  if (detailData.value.planCode && detailData.value.planName) {
    return `${detailData.value.planCode} / ${detailData.value.planName}`
  }
  return detailData.value.planName || detailData.value.planCode || '-'
}

/** 加载盘点任务详情 */
async function getDetail() {
  if (!currentId.value || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getStockTaking(currentId.value)
  } finally {
    toast.close()
  }
}

/** 编辑盘点任务 */
function handleEdit() {
  if (!currentId.value) {
    return
  }
  uni.navigateTo({ url: `/pages-mes/wm/stocktaking/task/form/index?id=${currentId.value}` })
}

/** 执行盘点 */
function handleExecute() {
  if (!currentId.value) {
    return
  }
  uni.navigateTo({ url: `/pages-mes/wm/stocktaking/task/form/index?id=${currentId.value}&mode=execute` })
}

/** 提交盘点任务 */
async function handleSubmitTask() {
  if (!currentId.value || !detailData.value) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认提交盘点任务「${detailData.value.name}」吗？提交后将不能修改。`,
    })
  } catch {
    return
  }
  await submitStockTaking(currentId.value)
  toast.success('提交成功')
  // 通知列表刷新
  uni.$emit('mes:wm:stocktaking:task:reload')
  await getDetail()
}

/** 取消盘点任务 */
async function handleCancelTask() {
  if (!currentId.value || !detailData.value) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认取消盘点任务「${detailData.value.name}」吗？取消后不可恢复。`,
    })
  } catch {
    return
  }
  await cancelStockTaking(currentId.value)
  toast.success('取消成功')
  // 通知列表刷新
  uni.$emit('mes:wm:stocktaking:task:reload')
  await getDetail()
}

/** 删除盘点任务 */
async function handleDelete() {
  if (!currentId.value || !detailData.value) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除盘点任务「${detailData.value.name}」吗？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteStockTaking(currentId.value)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:stocktaking:task:reload')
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
    <wd-navbar
      title="盘点任务详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- Tab 切换 -->
    <view class="bg-white">
      <wd-tabs v-model="tabType" shrink>
        <wd-tab title="基本信息" name="basic" />
        <wd-tab title="盘点清单" name="lines" />
        <wd-tab title="盘点结果" name="results" />
      </wd-tabs>
    </view>

    <!-- 基本信息 -->
    <scroll-view v-if="tabType === 'basic'" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="任务编码" :value="detailData?.code || '-'" />
        <wd-cell title="任务名称" :value="detailData?.name || '-'" />
        <wd-cell title="盘点类型">
          <dict-tag v-if="detailData?.type != null" :type="DICT_TYPE.MES_WM_STOCK_TAKING_TYPE" :value="detailData.type" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="盘点方案" :value="getPlanText()" />
        <wd-cell title="盘点日期" :value="formatDate(detailData?.takingDate) || '-'" />
        <wd-cell title="盘点人" :value="detailData?.userNickname || '-'" />
        <wd-cell title="单据状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_WM_STOCK_TAKING_TASK_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="是否盲盘">
          <dict-tag v-if="detailData" :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="String(Boolean(detailData.blindFlag))" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="冻结库存">
          <dict-tag v-if="detailData" :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="String(Boolean(detailData.frozen))" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="动态开始时间" :value="formatDateTime(detailData?.startTime) || '-'" />
        <wd-cell title="动态结束时间" :value="formatDateTime(detailData?.endTime) || '-'" />
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>

      <view class="h-180rpx" />
    </scroll-view>

    <!-- 盘点清单 -->
    <scroll-view v-if="tabType === 'lines' && currentId" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <TaskLinePreview :task-id="currentId" :show-title="false" />
      <view class="h-48rpx" />
    </scroll-view>

    <!-- 盘点结果 -->
    <scroll-view v-if="tabType === 'results' && currentId" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <TaskResultPreview :task-id="currentId" :show-title="false" />
      <view class="h-48rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="tabType === 'basic' && hasFooterActions" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="canUpdate"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="canSubmit"
          class="flex-1" type="success" @click="handleSubmitTask"
        >
          提交
        </wd-button>
        <wd-button
          v-if="canExecute"
          class="flex-1" type="primary" @click="handleExecute"
        >
          执行盘点
        </wd-button>
        <wd-button
          v-if="canCancel"
          class="flex-1" type="warning" @click="handleCancelTask"
        >
          取消
        </wd-button>
        <wd-button
          v-if="canDelete"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
