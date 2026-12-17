<!-- Hook 管理列表页：内置 Hook 只能开启、停用，自定义 Hook 可增删改 -->
<script lang="ts" setup>
import type { AiHookPageReqVO, AiHookRespVO } from '@/api/ai1/hook'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteHook, getHookPage, updateHookStatus } from '@/api/ai1/hook'
import { useAccess } from '@/hooks/useAccess'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'
import { navigateBackPlus } from '@/utils'
import { AiScriptTypeEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const list = ref<AiHookRespVO[]>([])
const queryParams = ref<AiHookPageReqVO>({})
const pagingRef = ref<ZPagingRef<AiHookRespVO>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getHookPage({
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

/** 搜索按钮操作 */
function handleQuery(data?: AiHookPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置按钮操作 */
function handleReset() {
  handleQuery()
}

/** 新增 Hook */
function handleCreate() {
  uni.navigateTo({ url: '/pages-ai1/hook/form/index' })
}

/** 编辑 Hook：只有自定义 Hook 可编辑 */
function handleEdit(item: AiHookRespVO) {
  uni.navigateTo({ url: `/pages-ai1/hook/form/index?id=${item.id}` })
}

/** 开启、停用：停用后 Agent 下拉不再显示，已选用的 Agent 不再执行 */
async function handleStatusChange(item: AiHookRespVO, { value }: { value: boolean | number | string }) {
  const enable = value === CommonStatusEnum.ENABLE
  const status = enable ? CommonStatusEnum.ENABLE : CommonStatusEnum.DISABLE
  try {
    await dialog.confirm({
      title: '提示',
      msg: enable
        ? `确认要开启 Hook【${item.name}】吗？`
        : `确认要停用 Hook【${item.name}】吗？停用后 Agent 下拉不再显示，已选用的 Agent 不再执行，重新开启即恢复。`,
    })
  } catch {
    return
  }
  await updateHookStatus(item.id, status)
  item.status = status
  toast.success('修改成功')
}

/** 删除 Hook：仍被 Agent 选用时由后端拒绝 */
async function handleDelete(item: AiHookRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: `是否确认删除 Hook【${item.name}】？` })
  } catch {
    return
  }
  await deleteHook(item.id)
  toast.success('删除成功')
  handleRefresh()
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:hook:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:hook:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="Hook 管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 说明 -->
    <view class="mx-24rpx mt-16rpx shrink-0 rounded-8rpx bg-[#e6f4ff] px-20rpx py-16rpx text-22rpx text-[#1677ff] leading-34rpx">
      Hook 在 Agent 每条回复的模型执行前后、每次工具执行前后被调用。内置 Hook 是 Spring Bean，只能开启、停用；自定义 Hook 是与后端同进程执行的 Groovy 脚本，需要平台开启 groovy-enabled。
    </view>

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
      empty-view-text="暂无 Hook"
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
          <view class="mb-12rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1">
              <view class="break-all text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
              <view v-if="item.description" class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#999]">
                {{ item.description }}
              </view>
            </view>
            <view class="shrink-0" @click.stop>
              <wd-switch
                :model-value="item.status"
                :active-value="CommonStatusEnum.ENABLE"
                :inactive-value="CommonStatusEnum.DISABLE"
                :disabled="!hasAccessByCodes(['ai1:hook:update'])"
                @change="handleStatusChange(item, $event)"
              />
            </view>
          </view>
          <view class="flex items-center gap-12rpx text-24rpx text-[#666]">
            <dict-tag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="item.type" />
            <text v-if="item.type === AiScriptTypeEnum.BEAN" class="min-w-0 flex-1 break-all text-22rpx font-mono">
              {{ item.className }}
            </text>
            <text v-else class="min-w-0 flex-1">
              Groovy 脚本
            </text>
          </view>
          <view class="mt-8rpx text-24rpx" :class="item.agentCount ? 'text-[#666]' : 'text-[#999]'">
            {{ item.agentCount ? `被 ${item.agentCount} 个 Agent 使用` : '未使用' }}
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            更新时间：{{ formatDateTime(item.updateTime) }}
          </view>
          <!-- 操作：自定义 Hook 可编辑、删除；内置 Hook 只读 -->
          <view
            v-if="item.type === AiScriptTypeEnum.GROOVY && hasAccessByCodes(['ai1:hook:update', 'ai1:hook:delete'])"
            class="mt-16rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx"
          >
            <wd-button v-if="hasAccessByCodes(['ai1:hook:update'])" size="small" variant="plain" @click="handleEdit(item)">
              编辑
            </wd-button>
            <wd-button v-if="hasAccessByCodes(['ai1:hook:delete'])" size="small" type="danger" variant="plain" @click="handleDelete(item)">
              删除
            </wd-button>
          </view>
          <view
            v-else-if="item.type === AiScriptTypeEnum.BEAN"
            class="mt-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx text-right text-22rpx text-[#999]"
          >
            内置只读
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['ai1:hook:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleCreate"
    />
  </view>
</template>
