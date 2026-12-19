<!-- 定时任务详情页 -->
<script lang="ts" setup>
import type { JobRespVO } from '@/api/infra/job'

import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteJob, getJob, getJobNextTimes, triggerJob, updateJobStatus } from '@/api/infra/job'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, InfraJobStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<JobRespVO>()
const nextTimes = ref<Date[]>([]) // 后续执行时间
const deleting = ref(false)
const moreActionVisible = ref(false)
const moreActions = computed(() => {
  const actions = []
  // 执行一次权限
  if (hasAccessByCodes(['infra:job:trigger'])) {
    actions.push({ name: '执行一次', value: 'run' })
  }
  // 更新状态权限
  if (hasAccessByCodes(['infra:job:update'])) {
    const isRunning = detailData.value?.status === InfraJobStatusEnum.NORMAL
    actions.push({ name: isRunning ? '暂停任务' : '开启任务', value: 'update-status' })
  }
  // 查看调度日志权限
  if (hasAccessByCodes(['infra:job:query'])) {
    actions.push({ name: '调度日志', value: 'view-log' })
  }
  return actions
})
const hasMoreActions = computed(() => moreActions.value.length > 0)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/job/index')
}

/** 加载定时任务详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getJob(id)
    nextTimes.value = await getJobNextTimes(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 执行一次定时任务 */
async function handleRun() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要立即执行一次该任务吗？',
    })
  } catch {
    return
  }
  try {
    toast.loading('执行中...')
    await triggerJob(id)
    toast.close()
    toast.success('执行成功')
  } catch {
    toast.close()
  }
}

/** 编辑定时任务 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-infra/job/job/form/index?id=${id}`,
  })
}

/** 删除定时任务 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该定时任务吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteJob(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('infra:job:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 更多操作 */
function handleMoreAction({ item }: { item: { value: string } }) {
  if (item.value === 'run') {
    handleRun()
  } else if (item.value === 'update-status') {
    handleUpdateStatus()
  } else if (item.value === 'view-log') {
    handleViewLog()
  }
}

/** 更新定时任务状态 */
async function handleUpdateStatus() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  const isRunning = detailData.value?.status === InfraJobStatusEnum.NORMAL
  const statusText = isRunning ? '暂停' : '开启'
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要${statusText}该任务吗？`,
    })
  } catch {
    return
  }

  try {
    toast.loading(`正在${statusText}中...`)
    const newStatus = isRunning ? InfraJobStatusEnum.STOP : InfraJobStatusEnum.NORMAL
    await updateJobStatus(id, newStatus)
    // 静默刷新详情，避免 success 被 loading 覆盖
    detailData.value = await getJob(id)
    toast.close()
    toast.success(`${statusText}成功`)
    uni.$emit('infra:job:reload')
  } catch {
    toast.close()
  }
}

/** 查看调度日志 */
function handleViewLog() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-infra/job/index?tab=log&jobId=${id}`,
  })
}

/** 初始化 */
onShow(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="定时任务详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="任务编号" :value="detailData?.id" />
        <wd-cell title="任务名称" :value="detailData?.name" />
        <wd-cell title="任务状态">
          <dict-tag :type="DICT_TYPE.INFRA_JOB_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="处理器名称" :value="detailData?.handlerName" />
        <wd-cell title="处理器参数" :value="detailData?.handlerParam" />
        <wd-cell title="CRON 表达式" :value="detailData?.cronExpression" />
        <wd-cell title="重试次数" :value="detailData?.retryCount" />
        <wd-cell title="重试间隔" :value="detailData?.retryInterval != null ? `${detailData.retryInterval} ms` : ''" />
        <wd-cell title="监控超时" :value="detailData?.monitorTimeout != null ? `${detailData.monitorTimeout} ms` : ''" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>

      <!-- 后续执行时间 -->
      <wd-cell-group v-if="nextTimes.length > 0" border title="后续执行时间" custom-class="mt-24rpx">
        <wd-cell v-for="(time, index) in nextTimes" :key="index" :title="`第 ${index + 1} 次`" :value="formatDateTime(time)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['infra:job:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['infra:job:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
        <wd-button
          v-if="hasMoreActions"
          class="flex-1" type="info" @click="moreActionVisible = true"
        >
          更多
        </wd-button>
      </view>
    </view>

    <!-- 更多操作菜单 -->
    <wd-action-sheet v-model="moreActionVisible" :actions="moreActions" @select="handleMoreAction" />
  </view>
</template>
