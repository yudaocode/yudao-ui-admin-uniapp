<!-- 我的 Agent 列表页 -->
<script lang="ts" setup>
import type { AiAgentPageReqVO, AiAgentRespVO } from '@/api/ai/agent'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteAgentMy, getAgentMyPage } from '@/api/ai/agent'
import { AI_LIST_LOADING_MORE } from '@/pages-ai/utils'
import { navigateBackPlus } from '@/utils'
import { AiAgentModeEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from './components/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const dialog = useDialog()
const list = ref<AiAgentRespVO[]>([])
const queryParams = ref<AiAgentPageReqVO>({})
const pagingRef = ref<ZPagingRef<AiAgentRespVO>>()
const addVisible = ref(false) // 新增方式面板显示状态
const addActions = [
  { name: '本地 ReAct', subname: '使用本地的模型、系统指令与挂载的资源', value: 'create' },
  { name: '智能创建', subname: '描述需求生成本地 ReAct 草稿，检查后保存', value: 'draft' },
  { name: '远端 A2A', subname: '把提问转发给远端的 A2A 智能体', value: 'a2a' },
] // 新增方式：先确定智能体类型，再进入编排台

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getAgentMyPage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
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
function handleQuery(data?: AiAgentPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 选择新增方式：远端 A2A 经 agentMode 进入编排台 */
function handleAddSelect({ item }: { item: { value: string } }) {
  if (item.value === 'a2a') {
    uni.navigateTo({ url: `/pages-ai/agent/form/index?agentMode=${AiAgentModeEnum.A2A}` })
    return
  }
  uni.navigateTo({ url: item.value === 'draft' ? '/pages-ai/agent/form/index?draft=1' : '/pages-ai/agent/form/index' })
}

/** 编辑 Agent：进入编排台 */
function handleEdit(item: AiAgentRespVO) {
  uni.navigateTo({ url: `/pages-ai/agent/form/index?id=${item.id}` })
}

/** 删除 Agent */
async function handleDelete(item: AiAgentRespVO) {
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定删除此 Agent？已有会话、消息和长期记忆会保留。',
    })
  } catch {
    return
  }
  // 发起删除
  await deleteAgentMy(item.id!)
  toast.success('删除成功')
  handleRefresh()
}

/** 打开 Agent 市场 */
function handleMarket() {
  uni.navigateTo({ url: '/pages-ai/agent/market/index' })
}

/** 开始对话 */
function handleChat(item: AiAgentRespVO) {
  uni.navigateTo({ url: `/pages-ai/session/index?agentId=${item.id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai:agent:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai:agent:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="Agent 配置" placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-26rpx pl-4rpx">
          <wd-icon name="arrow-left" size="38rpx" color="#333" @click="handleBack" />
          <text class="text-28rpx text-[#333]" @click="handleMarket">市场</text>
        </view>
      </template>
    </wd-navbar>

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- Agent 列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无 Agent"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="mb-16rpx flex items-start gap-20rpx">
            <view class="h-80rpx w-80rpx flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e8f3ff]">
              <wd-img v-if="item.avatar" :src="item.avatar" width="80rpx" height="80rpx" mode="aspectFill" />
              <wd-icon v-else name="robot" size="40rpx" color="#1677ff" />
            </view>
            <view class="min-w-0 flex-1">
              <view class="truncate text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
              <view v-if="item.agentMode === AiAgentModeEnum.A2A" class="mt-8rpx">
                <dict-tag :type="DICT_TYPE.AI_AGENT_MODE" :value="item.agentMode" />
              </view>
              <view v-else class="mt-8rpx truncate text-24rpx text-[#999]">
                {{ item.providerName }} / {{ item.modelName }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view class="line-clamp-2 break-all text-26rpx text-[#666]">
            {{ item.description || '暂无描述' }}
          </view>
          <view class="mt-12rpx flex items-center justify-between text-24rpx text-[#999]">
            <dict-tag :type="DICT_TYPE.AI_AGENT_CATEGORY" :value="item.category" />
            <text>{{ formatDateTime(item.createTime) }}</text>
          </view>
          <!-- 卡片操作 -->
          <view class="mt-16rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx">
            <wd-button size="small" variant="plain" :disabled="item.status !== CommonStatusEnum.ENABLE" @click="handleChat(item)">
              开始对话
            </wd-button>
            <wd-button size="small" variant="plain" @click="handleEdit(item)">
              编辑
            </wd-button>
            <wd-button size="small" type="danger" variant="plain" @click="handleDelete(item)">
              删除
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮：选择智能体类型后进入编排台 -->
    <wd-fab
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="addVisible = true"
    />
    <wd-action-sheet
      v-model="addVisible"
      :actions="addActions"
      title="新建 Agent"
      cancel-text="取消"
      @select="handleAddSelect"
    />
  </view>
</template>
