<script lang="ts" setup>
import type { BpmTaskPageReqVO, BpmTaskRespVO } from '@/api/bpm/task'

import { onMounted, onUnmounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getTaskDonePage, withdrawTask } from '@/api/bpm/task'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import DoneSearchForm from './done-search-form.vue'
import '../styles/index.scss'

const dialog = useDialog()
const toast = useToast()
const list = ref<BpmTaskRespVO[]>([])
const pagingRef = ref<ZPagingRef<BpmTaskRespVO>>()
const queryParams = ref<BpmTaskPageReqVO>({})
const withdrawing = ref(false) // 撤回提交中，防止重复撤回

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getTaskDonePage({ ...queryParams.value, pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data?: BpmTaskPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看已办任务详情 */
function handleDetail(item: BpmTaskRespVO) {
  uni.navigateTo({ url: `/pages-bpm/process-instance/detail/index?id=${item.processInstance.id}&taskId=${item.id}` })
}

/** 撤回任务 */
async function handleWithdraw(item: BpmTaskRespVO) {
  if (withdrawing.value) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要撤回该任务吗？',
    })
  } catch {
    return
  }
  withdrawing.value = true
  try {
    await withdrawTask(item.id)
    toast.success('撤回成功')
    uni.$emit('bpm:task:reload')
  } finally {
    withdrawing.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('bpm:task:reload', handleRefresh)
})

/** 卸载 */
onUnmounted(() => {
  uni.$off('bpm:task:reload', handleRefresh)
})
</script>

<template>
  <view class="h-full min-h-0 flex flex-col">
    <!-- 搜索 -->
    <DoneSearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无已办任务"
      @query="queryList"
    >
      <view class="bpm-list">
        <view
          v-for="item in list"
          :key="item.id"
          class="bpm-card"
          @click="handleDetail(item)"
        >
          <view class="bpm-card-content">
            <view class="bpm-card-header">
              <view class="bpm-card-title">
                {{ item.processInstance?.name }}
              </view>
              <dict-tag :type="DICT_TYPE.BPM_TASK_STATUS" :value="item.status" />
            </view>
            <view v-if="item.processInstance?.summary?.length" class="bpm-summary">
              <view v-for="(s, idx) in item.processInstance.summary" :key="idx" class="bpm-summary-item">
                <text class="text-[#999]">{{ s.key }}：</text>
                <text>{{ s.value }}</text>
              </view>
            </view>
            <view class="bpm-summary-item">
              <text class="text-[#999]">审批意见：</text>
              <text>{{ item.reason }}</text>
            </view>
            <view class="bpm-card-info">
              <view class="bpm-user">
                <view class="bpm-avatar">
                  {{ item.processInstance?.startUser?.nickname?.[0] || '?' }}
                </view>
                <text class="bpm-nickname">{{ item.processInstance?.startUser?.nickname }}</text>
              </view>
              <text class="bpm-time">{{ formatDateTime(item.createTime) }}</text>
            </view>
          </view>
          <view class="bpm-actions">
            <view class="bpm-action-btn" @click.stop="handleWithdraw(item)">
              <text>撤回</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
