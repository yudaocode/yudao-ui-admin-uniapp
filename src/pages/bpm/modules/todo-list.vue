<script lang="ts" setup>
import type { BpmTaskPageReqVO, BpmTaskRespVO } from '@/api/bpm/task'

import { onMounted, onUnmounted, ref } from 'vue'

import { getTaskTodoPage } from '@/api/bpm/task'
import { DICT_TYPE } from '@/utils/constants'
import { formatPast } from '@/utils/date'

import TodoSearchForm from './todo-search-form.vue'
import '../styles/index.scss'

const list = ref<BpmTaskRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<BpmTaskRespVO>>() // 分页组件引用
const queryParams = ref<BpmTaskPageReqVO>({}) // 查询参数

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getTaskTodoPage({ ...queryParams.value, pageNo, pageSize })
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

/** 查看待办任务详情 */
function handleDetail(item: BpmTaskRespVO) {
  uni.navigateTo({ url: `/pages-bpm/processInstance/detail/index?id=${item.processInstance.id}&taskId=${item.id}` })
}

/** 进入同意审批页 */
function handleApprove(item: BpmTaskRespVO) {
  uni.navigateTo({ url: `/pages-bpm/processInstance/detail/audit/index?processInstanceId=${item.processInstance.id}&taskId=${item.id}&pass=true` })
}

/** 进入拒绝审批页 */
function handleReject(item: BpmTaskRespVO) {
  uni.navigateTo({ url: `/pages-bpm/processInstance/detail/audit/index?processInstanceId=${item.processInstance.id}&taskId=${item.id}&pass=false` })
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
    <TodoSearchForm @search="handleQuery" @reset="handleReset" />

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
      empty-view-text="暂无待办任务"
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
            <view class="bpm-card-info">
              <view class="bpm-user">
                <view class="bpm-avatar">
                  {{ item.processInstance?.startUser?.nickname?.[0] || '?' }}
                </view>
                <text class="bpm-nickname">{{ item.processInstance?.startUser?.nickname }}</text>
              </view>
              <text class="bpm-time--warning">{{ formatPast(item.createTime) }}</text>
            </view>
          </view>
          <view class="bpm-actions">
            <view class="bpm-action-btn" @click.stop="handleReject(item)">
              <text>拒绝</text>
            </view>
            <view class="bpm-action-btn" @click.stop="handleApprove(item)">
              <text>同意</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
