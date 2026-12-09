<!-- 定时任务管理页 -->
<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'

import { navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'

import JobList from './modules/job-list.vue'
import LogList from './modules/log-list.vue'

const props = defineProps<{
  tab?: string
  jobId?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const tabTypes: string[] = ['job', 'log'] // 标签页顺序
const tabIndex = ref(0) // 当前标签页下标
const tabType = computed<string>(() => tabTypes[tabIndex.value]) // 当前标签页类型
const selectedJobId = ref<number>() // 选中的任务编号

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 切换标签页 */
function handleTabChange({ index }: { index: number }) {
  tabIndex.value = index
}

/** 查看调度日志 */
function handleViewLog(jobId: number) {
  selectedJobId.value = jobId
  tabIndex.value = 1 // 切换到调度日志 tab
}

/** 初始化 */
onMounted(() => {
  // 支持通过 URL 参数切换到日志 tab
  if (props.tab === 'log') {
    tabIndex.value = 1
    if (props.jobId) {
      selectedJobId.value = parseId(props.jobId)
    }
  }
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="定时任务"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 标签页 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" shrink @change="handleTabChange">
        <wd-tab title="定时任务" />
        <wd-tab title="调度日志" />
      </wd-tabs>
    </view>
    <!-- 列表 -->
    <JobList v-if="tabType === 'job'" class="min-h-0 flex-1" @view-log="handleViewLog" />
    <LogList v-if="tabType === 'log'" :job-id="selectedJobId" class="min-h-0 flex-1" />
  </view>
</template>
