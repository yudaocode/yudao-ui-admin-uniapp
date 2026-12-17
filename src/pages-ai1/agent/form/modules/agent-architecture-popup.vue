<script lang="ts" setup>
import type { AiAgentSaveReqVO } from '@/api/ai1/agent'

import { computed, ref } from 'vue'

import { getSimpleAgentList } from '@/api/ai1/agent'
import { getSimpleHookList } from '@/api/ai1/hook'
import { getSimpleKnowledgeList } from '@/api/ai1/knowledge/knowledge'
import { getSimpleMcpList } from '@/api/ai1/mcp'
import { getSimpleModelList } from '@/api/ai1/model/model'
import { getSimpleSensitiveWordConfigList } from '@/api/ai1/safety'
import { getUsableSimpleSandboxConfigList } from '@/api/ai1/sandbox'
import { getSimpleSkillList } from '@/api/ai1/skill'
import { getSimpleToolList } from '@/api/ai1/tool'
import { getSimpleWorkflowList } from '@/api/ai1/workflow'
import { AiModelTypeEnum } from '@/utils/constants'

/** 能力预览的资源分组 */
interface ResourceGroup {
  key: string
  title: string
  icon: string
  names: string[]
}

const NAME_LIMIT = 4 // 一个分组最多列出的名称数量

const visible = ref(false)
const loading = ref(false) // 名称的加载中
const loaded = ref(false) // 名称只加载一次
const agent = ref<Partial<AiAgentSaveReqVO>>({})
const nameMaps = ref<Record<string, Map<number, string>>>({}) // 各类资源的名称，加载失败的类别按编号展示

/** 编号转名称；名称没有加载到时展示编号 */
function toNames(kind: string, ids?: (number | undefined)[]) {
  return (ids ?? [])
    .filter((id): id is number => !!id)
    .map(id => nameMaps.value[kind]?.get(id) ?? `#${id}`)
}

/** 构建分组：只包含已启用并且有内容的 */
function buildGroups(items: [boolean | undefined, string, string, string, string[]][]) {
  return items
    .filter(([enabled, , , , names]) => enabled && names.length > 0)
    .map(([, key, title, icon, names]) => ({ key, title, icon, names }) as ResourceGroup)
}

const inputs = computed(() => buildGroups([
  [true, 'model', '模型', 'robot', toNames('model', [agent.value.modelId])],
  [true, 'sandbox', '代码沙箱', 'code-square', toNames('sandbox', [agent.value.sandboxConfigId])],
  [true, 'hook', 'Hook', 'interaction', toNames('hook', agent.value.hookIds)],
  [agent.value.sensitiveFilterEnabled, 'sensitive', '敏感词过滤', 'safe', toNames('sensitive', [agent.value.sensitiveWordConfigId])],
])) // 作用于 Agent 的：模型、沙箱、Hook、敏感词
const outputs = computed(() => buildGroups([
  [agent.value.toolEnabled, 'tool', '工具', 'tool', toNames('tool', agent.value.toolIds)],
  [agent.value.workflowEnabled, 'workflow', '工作流', 'branch', toNames('workflow', agent.value.workflowIds)],
  [agent.value.mcpEnabled, 'mcp', 'MCP', 'link', toNames('mcp', agent.value.mcpIds)],
  [agent.value.knowledgeEnabled, 'knowledge', '知识库', 'book', toNames('knowledge', agent.value.knowledgeBaseIds)],
  [agent.value.skillEnabled, 'skill', 'Skill', 'bulb', toNames('skill', agent.value.skillIds)],
  [agent.value.subAgentEnabled, 'subAgent', '子 Agent', 'user-group', toNames('agent', agent.value.subAgentIds)],
  [agent.value.webSearchEnabled, 'webSearch', '联网搜索', 'search-line', ['已开启']],
  [agent.value.memoryEnabled, 'memory', '长期记忆', 'storage', ['已开启']],
  [agent.value.taskEnabled, 'task', '任务', 'list', ['todo_write']],
  [agent.value.askQuestionEnabled, 'askQuestion', '向用户提问', 'question-circle', ['ask_question']],
])) // Agent 挂载的资源与能力
const agentSubtitle = computed(() => {
  const version = `v${agent.value.version || '1.0.0'}`
  return agent.value.maxIterations != null ? `${version} · 最多 ${agent.value.maxIterations} 轮` : version
})

/** 加载各类资源的名称：互不影响，失败的类别按编号展示 */
async function loadNames() {
  loading.value = true
  try {
    const loaders: Record<string, () => Promise<{ id?: number, name?: string }[]>> = {
      model: () => getSimpleModelList(AiModelTypeEnum.CHAT),
      tool: () => getSimpleToolList(),
      workflow: () => getSimpleWorkflowList(),
      mcp: () => getSimpleMcpList(),
      knowledge: () => getSimpleKnowledgeList(),
      skill: () => getSimpleSkillList(),
      agent: () => getSimpleAgentList(),
      sandbox: () => getUsableSimpleSandboxConfigList(),
      hook: () => getSimpleHookList(),
      sensitive: () => getSimpleSensitiveWordConfigList(),
    }
    const kinds = Object.keys(loaders)
    const results = await Promise.allSettled(kinds.map(kind => loaders[kind]()))
    const maps: Record<string, Map<number, string>> = {}
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        maps[kinds[index]] = new Map(result.value.map(item => [item.id!, item.name ?? '']))
      }
    })
    nameMaps.value = maps
    loaded.value = true
  } finally {
    loading.value = false
  }
}

/** 打开能力预览：按编排台当前的值展示 */
function open(data: Partial<AiAgentSaveReqVO>) {
  agent.value = data
  visible.value = true
  if (!loaded.value && !loading.value) {
    loadNames()
  }
}

/** 编排台打开能力预览 */
defineExpose({ open })
</script>

<template>
  <!-- 能力预览：只读，按表单当前的值展示 Agent 与模型、挂载资源、其他能力的关系，未启用的不展示 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    custom-style="border-radius: 32rpx 32rpx 0 0;"
  >
    <view class="flex flex-col" style="max-height: 85vh;">
      <view class="flex shrink-0 items-center justify-between px-24rpx pb-16rpx pt-24rpx">
        <text class="text-32rpx text-[#222] font-semibold">能力预览</text>
        <wd-icon name="close" size="36rpx" color="#999" @click="visible = false" />
      </view>
      <scroll-view scroll-y class="min-h-0 flex-1">
        <view class="px-24rpx pb-32rpx">
          <view v-if="loading" class="py-16rpx text-center text-24rpx text-[#999]">
            名称加载中...
          </view>
          <!-- 作用于 Agent -->
          <view
            v-for="group in inputs"
            :key="group.key"
            class="mb-16rpx rounded-12rpx bg-[#f7f8fa] px-20rpx py-16rpx"
          >
            <view class="flex items-center gap-8rpx">
              <wd-icon :name="group.icon" size="30rpx" color="#1677ff" />
              <text class="text-26rpx text-[#333] font-semibold">{{ group.title }}</text>
              <wd-tag v-if="group.names.length > 1" type="primary" variant="light" round>
                {{ group.names.length }}
              </wd-tag>
            </view>
            <view v-for="(name, index) in group.names.slice(0, NAME_LIMIT)" :key="index" class="mt-6rpx truncate text-24rpx text-[#666]">
              {{ name }}
            </view>
            <view v-if="group.names.length > NAME_LIMIT" class="mt-6rpx text-22rpx text-[#999]">
              等 {{ group.names.length }} 项
            </view>
          </view>
          <view v-if="inputs.length" class="flex justify-center py-4rpx">
            <wd-icon name="arrow-down" size="36rpx" color="#bbb" />
          </view>

          <!-- Agent -->
          <view class="flex items-center gap-20rpx border-2rpx border-[#1677ff] rounded-12rpx border-solid bg-white px-24rpx py-20rpx">
            <view class="h-72rpx w-72rpx flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e8f3ff]">
              <wd-img v-if="agent.avatar" :src="agent.avatar" width="72rpx" height="72rpx" mode="aspectFill" />
              <wd-icon v-else name="robot" size="36rpx" color="#1677ff" />
            </view>
            <view class="min-w-0 flex-1">
              <view class="truncate text-30rpx text-[#333] font-semibold">
                {{ agent.name || '未命名 Agent' }}
              </view>
              <view class="mt-4rpx truncate text-22rpx text-[#999]">
                {{ agentSubtitle }}
              </view>
            </view>
          </view>

          <!-- Agent 挂载 -->
          <view v-if="outputs.length" class="flex justify-center py-4rpx">
            <wd-icon name="arrow-down" size="36rpx" color="#bbb" />
          </view>
          <view class="grid grid-cols-2 gap-16rpx">
            <view
              v-for="group in outputs"
              :key="group.key"
              class="min-w-0 rounded-12rpx bg-[#f7f8fa] px-20rpx py-16rpx"
            >
              <view class="flex items-center gap-8rpx">
                <wd-icon :name="group.icon" size="30rpx" color="#1677ff" />
                <text class="truncate text-26rpx text-[#333] font-semibold">{{ group.title }}</text>
                <wd-tag v-if="group.names.length > 1" type="primary" variant="light" round>
                  {{ group.names.length }}
                </wd-tag>
              </view>
              <view v-for="(name, index) in group.names.slice(0, NAME_LIMIT)" :key="index" class="mt-6rpx truncate text-24rpx text-[#666]">
                {{ name }}
              </view>
              <view v-if="group.names.length > NAME_LIMIT" class="mt-6rpx text-22rpx text-[#999]">
                等 {{ group.names.length }} 项
              </view>
            </view>
          </view>
          <view v-if="!inputs.length && !outputs.length" class="py-24rpx text-center text-24rpx text-[#999]">
            还没有配置模型与能力
          </view>
        </view>
      </scroll-view>
    </view>
  </wd-popup>
</template>
