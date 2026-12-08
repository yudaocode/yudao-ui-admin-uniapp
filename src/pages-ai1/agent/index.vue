<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="Agent 配置"
      right-text="市场"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
      @click-right="handleMarket"
    />

    <!-- 搜索组件 -->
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
                {{ item.name || '-' }}
              </view>
              <view class="mt-8rpx truncate text-24rpx text-[#999]">
                {{ item.providerName || '-' }} / {{ item.modelName || '-' }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view class="line-clamp-2 break-all text-26rpx text-[#666]">
            {{ item.description || '暂无描述' }}
          </view>
          <view class="mt-12rpx flex items-center justify-between text-24rpx text-[#999]">
            <dict-tag :type="DICT_TYPE.AI_AGENT_CATEGORY" :value="item.category" />
            <text>{{ formatDateTime(item.createTime) || '-' }}</text>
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

    <!-- 新增按钮：普通新增 / 智能创建 -->
    <wd-fab
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="addVisible = true"
    />
    <wd-action-sheet
      v-model="addVisible"
      :actions="addActions"
      cancel-text="取消"
      @select="handleAddSelect"
    />
  </view>
</template>

<script lang="ts" setup>
import type { AiAgentRespVO } from '@/api/ai1/agent'
import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'
import { deleteAgentMy, getAgentMyPage } from '@/api/ai1/agent'
import { navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import SearchForm from './components/search-form.vue'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const dialog = useDialog()
const list = ref<AiAgentRespVO[]>([]) // 列表数据
const queryParams = ref<Record<string, any>>({}) // 查询参数
const pagingRef = ref<any>() // 分页组件引用
const addVisible = ref(false) // 新增方式面板显示状态
const addActions = [ // 新增方式：普通表单；智能创建先生成草稿再回填表单
  { name: '新增', value: 'create' },
  { name: '智能创建', value: 'draft' },
]

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询我的 Agent 列表 */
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

/** 搜索按钮操作 */
function handleQuery(data?: Record<string, any>) {
  queryParams.value = { ...data }
  reload()
}

/** 重置按钮操作 */
function handleReset() {
  handleQuery()
}

/** 重新加载 */
function reload() {
  pagingRef.value?.reload()
}

/** 打开 Agent 市场 */
function handleMarket() {
  uni.navigateTo({ url: '/pages-ai1/agent/market/index' })
}

/** 选择新增方式 */
function handleAddSelect({ item }: { item: { value: string } }) {
  uni.navigateTo({ url: item.value === 'draft' ? '/pages-ai1/agent/form/index?draft=1' : '/pages-ai1/agent/form/index' })
}

/** 编辑 Agent */
function handleEdit(item: AiAgentRespVO) {
  uni.navigateTo({ url: `/pages-ai1/agent/form/index?id=${item.id}` })
}

/** 开始对话 */
function handleChat(item: AiAgentRespVO) {
  uni.navigateTo({ url: `/pages-ai1/session/index?agentId=${item.id}` })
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
  await deleteAgentMy(item.id!)
  toast.success('删除成功')
  reload()
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:agent:reload', reload)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:agent:reload', reload)
})
</script>
