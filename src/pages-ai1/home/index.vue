<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="AI 首页"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 主体内容：按手机屏幕纵向排列最近会话、常用 Agent、快捷入口、个人用量 -->
    <scroll-view scroll-y class="min-h-0 flex-1">
      <view class="p-24rpx">
        <!-- 继续会话 -->
        <RecentList
          :sessions="recentSessions"
          :total="sessionList.length"
          :loading="sessionLoading"
          @new="handleNewSession"
          @more="openSessionList"
          @open-session="openSession"
        />

        <!-- 从 Agent 新建 -->
        <AgentList
          :agents="commonAgents"
          :loading="agentLoading"
          :last-session="lastSession"
          @new="handleNewSession"
          @open-agent="openAgent"
        />

        <!-- 快捷入口与市场 -->
        <QuickEntryList ref="quickEntryListRef" />

        <!-- 我的使用概览 -->
        <HomeUsage ref="usageRef" />
      </view>
    </scroll-view>
  </view>
</template>

<script lang="ts" setup>
import type { AiAgentRespVO } from '@/api/ai1/agent'
import type { AiSessionRespVO } from '@/api/ai1/session'
import { onShow } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'
import { getSimpleAgentList } from '@/api/ai1/agent'
import { getSessionMyList } from '@/api/ai1/session'
import { navigateBackPlus } from '@/utils'
import { toTimestamp } from '@/utils/date'
import AgentList from './modules/agent-list.vue'
import HomeUsage from './modules/home-usage.vue'
import QuickEntryList from './modules/quick-entry-list.vue'
import RecentList from './modules/recent-list.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const RECENT_SESSION_SIZE = 5 // 最近会话的展示条数
const COMMON_AGENT_SIZE = 6 // 常用 Agent 的展示个数

const quickEntryListRef = ref<InstanceType<typeof QuickEntryList>>() // 快捷入口组件引用
const usageRef = ref<InstanceType<typeof HomeUsage>>() // 使用概览组件引用

const sessionLoading = ref(true) // 会话加载中
const sessionList = ref<AiSessionRespVO[]>([]) // 我的全部会话
const agentLoading = ref(true) // Agent 加载中
const agentList = ref<AiAgentRespVO[]>([]) // 当前可用的 Agent

let initialized = false // 是否已完成首次加载

const sortedSessions = computed(() => { // 按最近活跃时间倒序排列的全部会话
  return [...sessionList.value].sort((a, b) => toTimestamp(b.updateTime) - toTimestamp(a.updateTime))
})

const recentSessions = computed(() => sortedSessions.value.slice(0, RECENT_SESSION_SIZE)) // 最近会话
const lastSession = computed<AiSessionRespVO | undefined>(() => recentSessions.value[0]) // 最后一条会话

const commonAgents = computed(() => { // 常用 Agent：先按最近会话用过的顺序，不足时用可用列表补齐
  const result: AiAgentRespVO[] = []
  const add = (agent?: AiAgentRespVO) => {
    if (agent && result.length < COMMON_AGENT_SIZE && !result.includes(agent)) {
      result.push(agent)
    }
  }
  sortedSessions.value.forEach(session => add(agentList.value.find(item => item.id === session.agentId)))
  agentList.value.forEach(add)
  return result
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载我的会话 */
async function getSessionList() {
  try {
    sessionList.value = await getSessionMyList()
  } catch {
    sessionList.value = []
  } finally {
    sessionLoading.value = false
  }
}

/** 加载当前可用的 Agent */
async function getAgentList() {
  try {
    agentList.value = await getSimpleAgentList()
  } catch {
    agentList.value = []
  } finally {
    agentLoading.value = false
  }
}

/** 新建会话 */
function handleNewSession() {
  uni.navigateTo({ url: '/pages-ai1/session/index' })
}

/** 全部会话：携带明确意图在会话页初始化后展开历史会话抽屉 */
function openSessionList() {
  uni.navigateTo({ url: '/pages-ai1/session/index?intent=sessions' })
}

/** 继续指定会话 */
function openSession(session: AiSessionRespVO) {
  uni.navigateTo({ url: `/pages-ai1/session/index?id=${session.id}` })
}

/** 从指定 Agent 开始新会话 */
function openAgent(agentId: number) {
  uni.navigateTo({ url: `/pages-ai1/session/index?agentId=${agentId}` })
}

/** 初始化 */
onMounted(async () => {
  quickEntryListRef.value?.getResourceCounts()
  await Promise.all([getSessionList(), getAgentList(), usageRef.value?.getUsage()])
  initialized = true
})

/** 返回首页时刷新会话、常用 Agent、资源数量与个人用量 */
onShow(() => {
  if (!initialized) {
    return
  }
  getSessionList()
  getAgentList()
  quickEntryListRef.value?.getResourceCounts()
  usageRef.value?.getUsage()
})
</script>
