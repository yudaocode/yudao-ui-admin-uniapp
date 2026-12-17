<!-- AI 沙箱实例列表页：已回收的实例仍可查 -->
<script lang="ts" setup>
import type { AiSandboxConfigRespVO } from '@/api/ai1/sandbox'
import type { AiSandboxInstancePageReqVO, AiSandboxInstanceRespVO } from '@/api/ai1/sandbox/instance'

import { computed, onMounted, ref } from 'vue'

import { getSimpleSandboxConfigList } from '@/api/ai1/sandbox'
import { getSandboxInstancePage } from '@/api/ai1/sandbox/instance'
import { getDictLabel } from '@/hooks/useDict'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'
import { getTopPopupModalStyle, getTopPopupStyle, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{
  sandboxConfigId?: string // 预填的沙箱配置：从配置列表「查看容器」进入时带入
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<AiSandboxInstanceRespVO[]>([])
const queryParams = ref<AiSandboxInstancePageReqVO>({
  sandboxConfigId: parseId(props.sandboxConfigId) || undefined,
})
const pagingRef = ref<ZPagingRef<AiSandboxInstanceRespVO>>()
const searchVisible = ref(false) // 筛选弹窗
const searchForm = ref<AiSandboxInstancePageReqVO>({}) // 筛选弹窗中编辑的条件
const configList = ref<AiSandboxConfigRespVO[]>([]) // 沙箱配置筛选：含已停用
const searchPlaceholder = computed(() => {
  const conditions: string[] = []
  if (queryParams.value.sandboxConfigId) {
    conditions.push(`配置:${getSandboxConfigName(queryParams.value.sandboxConfigId)}`)
  }
  if (queryParams.value.status !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.AI_SANDBOX_INSTANCE_STATUS, queryParams.value.status)}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '筛选沙箱实例'
})

/** 沙箱配置名称：已删除时显示编号 */
function getSandboxConfigName(id: number) {
  return configList.value.find(item => item.id === id)?.name || `配置#${id}`
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/sandbox/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getSandboxInstancePage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 打开筛选弹窗 */
function openSearch() {
  searchForm.value = { ...queryParams.value }
  searchVisible.value = true
}

/** 搜索 */
function handleQuery() {
  searchVisible.value = false
  queryParams.value = { ...searchForm.value }
  pagingRef.value?.reload()
}

/** 重置 */
function handleReset() {
  searchForm.value = {}
  handleQuery()
}

/** 初始化 */
onMounted(async () => {
  configList.value = await getSimpleSandboxConfigList()
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="沙箱实例"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 筛选 -->
    <view @click="openSearch">
      <wd-search :placeholder="searchPlaceholder" hide-cancel disabled />
    </view>

    <!-- 实例列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无沙箱实例"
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
          <view class="mb-12rpx flex items-center justify-between gap-16rpx">
            <view class="flex flex-wrap items-center gap-12rpx">
              <text class="text-28rpx text-[#333] font-semibold">实例 #{{ item.id }}</text>
              <wd-tag :type="item.shared ? 'warning' : 'default'" variant="light">
                {{ item.shared ? '共享' : '独立' }}
              </wd-tag>
            </view>
            <dict-tag :type="DICT_TYPE.AI_SANDBOX_INSTANCE_STATUS" :value="item.status" />
          </view>
          <view class="text-24rpx text-[#666]">
            沙箱配置：{{ getSandboxConfigName(item.sandboxConfigId) }}
          </view>
          <view class="mt-8rpx break-all text-24rpx text-[#666]">
            用户 / Agent：{{ item.userNickname || (item.userId ? `用户#${item.userId}` : '') }} / {{ item.agentName }}
          </view>
          <view v-if="item.containerId" class="mt-8rpx break-all text-24rpx text-[#666]">
            容器：{{ item.containerId }}
          </view>
          <view v-if="item.workspacePath" class="mt-8rpx break-all text-24rpx text-[#666]">
            工作目录：{{ item.workspacePath }}
          </view>
          <view v-if="item.sessions?.length" class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#999]">
            关联会话：{{ item.sessions.map(session => session.title || `会话#${session.id}`).join('、') }}
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            最后活跃：{{ formatDateTime(item.lastActiveTime) }}
          </view>
          <view class="mt-4rpx text-22rpx text-[#999]">
            创建时间：{{ formatDateTime(item.createTime) }}
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 筛选弹窗 -->
    <wd-popup
      v-model="searchVisible"
      position="top"
      :custom-style="getTopPopupStyle()"
      :modal-style="getTopPopupModalStyle()"
      @close="searchVisible = false"
    >
      <view class="yd-search-form-container">
        <yd-search-picker
          v-model="searchForm.sandboxConfigId"
          label="沙箱配置"
          :columns="configList"
          label-key="name"
          value-key="id"
          filterable
          all-option
        />
        <yd-search-picker v-model="searchForm.status" label="状态" :dict-type="DICT_TYPE.AI_SANDBOX_INSTANCE_STATUS" all-option />
        <view class="yd-search-form-actions">
          <wd-button class="flex-1" variant="plain" @click="handleReset">
            重置
          </wd-button>
          <wd-button class="flex-1" type="primary" @click="handleQuery">
            搜索
          </wd-button>
        </view>
      </view>
    </wd-popup>
  </view>
</template>
