<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="我的记忆"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索栏 -->
    <wd-search
      v-model="keyword"
      placeholder="搜索 Agent"
      hide-cancel
    />

    <!-- 已开启记忆的可用 Agent 列表 -->
    <scroll-view scroll-y class="min-h-0 flex-1">
      <view class="p-24rpx">
        <view v-if="loading" class="py-80rpx text-center">
          <wd-loading />
        </view>
        <view v-else-if="loadError" class="py-120rpx text-center">
          <view class="text-26rpx text-[#999]">
            Agent 列表加载失败，请稍后重试
          </view>
          <wd-button class="mt-24rpx" size="small" variant="plain" @click="loadAgents">
            重试
          </wd-button>
        </view>
        <view v-else-if="agents.length === 0" class="py-120rpx text-center text-26rpx text-[#999]">
          暂无可编辑记忆的 Agent
        </view>
        <view v-else-if="filteredAgents.length === 0" class="py-120rpx text-center text-26rpx text-[#999]">
          未找到匹配的 Agent
        </view>
        <template v-else>
          <view
            v-for="item in filteredAgents"
            :key="item.id"
            class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
            @click="openMemory(item)"
          >
            <view class="flex items-center gap-20rpx">
              <AgentAvatar :avatar="item.avatar" size="72rpx" />
              <view class="min-w-0 flex-1">
                <view class="truncate text-30rpx text-[#333] font-semibold">
                  {{ item.name }}
                </view>
                <view class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#666]">
                  {{ item.description || '暂无简介' }}
                </view>
              </view>
              <view class="shrink-0" @click.stop>
                <wd-button size="small" type="primary" variant="plain" @click="openMemory(item)">
                  编辑记忆
                </wd-button>
              </view>
            </view>
          </view>
        </template>
      </view>
    </scroll-view>

    <!-- 个人长期记忆编辑弹窗 -->
    <MemoryPopup ref="memoryRef" :agent-id="selectedAgentId" />
  </view>
</template>

<script lang="ts" setup>
import type { AiAgentRespVO } from '@/api/ai1/agent'
import { computed, onMounted, ref } from 'vue'
import { getSimpleAgentList } from '@/api/ai1/agent'
import AgentAvatar from '@/pages-ai1/session/components/agent-avatar.vue'
import MemoryPopup from '@/pages-ai1/session/components/memory-popup.vue'
import { navigateBackPlus } from '@/utils'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const loading = ref(false) // 加载中
const loadError = ref(false) // 是否加载失败
const keyword = ref('') // Agent 筛选关键词
const agents = ref<AiAgentRespVO[]>([]) // 已开启记忆的可用 Agent
const selectedAgentId = ref<number>() // 当前编辑记忆的 Agent 编号
const memoryRef = ref<InstanceType<typeof MemoryPopup>>() // 记忆编辑弹窗引用

const filteredAgents = computed(() => { // 按关键词筛选后的 Agent
  const search = keyword.value.trim().toLowerCase()
  if (!search) {
    return agents.value
  }
  return agents.value.filter(agent => (agent.name || '').toLowerCase().includes(search))
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载已开启记忆的可用 Agent 列表 */
async function loadAgents() {
  if (loading.value) {
    return
  }
  loading.value = true
  loadError.value = false
  try {
    agents.value = (await getSimpleAgentList()).filter(agent => agent.memoryEnabled)
  } catch {
    agents.value = []
    loadError.value = true
  } finally {
    loading.value = false
  }
}

/** 打开个人记忆编辑弹窗 */
async function openMemory(agent: AiAgentRespVO) {
  selectedAgentId.value = agent.id
  await memoryRef.value?.open(agent.id)
}

/** 初始化 */
onMounted(() => {
  loadAgents()
})
</script>
