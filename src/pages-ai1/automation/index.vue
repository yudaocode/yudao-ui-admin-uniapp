<!-- 定时任务列表页 -->
<script lang="ts" setup>
import type { AiAutomationPageReqVO, AiAutomationRespVO } from '@/api/ai1/automation'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteAutomation, executeAutomation, getAutomationPage, updateAutomationStatus } from '@/api/ai1/automation'
import { useAccess } from '@/hooks/useAccess'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'
import { navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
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
const list = ref<AiAutomationRespVO[]>([])
const queryParams = ref<AiAutomationPageReqVO>({})
const pagingRef = ref<ZPagingRef<AiAutomationRespVO>>()
const executingId = ref<number>() // 正在提交「执行一次」的任务编号

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getAutomationPage({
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
function handleQuery(data?: AiAutomationPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增、编辑定时任务 */
function handleForm(item?: AiAutomationRespVO) {
  uni.navigateTo({ url: `/pages-ai1/automation/form/index${item ? `?id=${item.id}` : ''}` })
}

/** 查看执行日志 */
function handleLog(item: AiAutomationRespVO) {
  uni.navigateTo({ url: `/pages-ai1/automation/log/index?automationId=${item.id}&name=${encodeURIComponent(item.name)}` })
}

/** 执行一次：异步执行，打开执行日志查看结果 */
async function handleExecute(item: AiAutomationRespVO) {
  if (executingId.value === item.id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: `确认要立即执行一次任务【${item.name}】吗？` })
  } catch {
    return
  }
  executingId.value = item.id
  try {
    await executeAutomation(item.id)
    toast.success('已开始执行，可在执行日志中查看结果')
    handleLog(item)
    handleRefresh()
  } finally {
    executingId.value = undefined
  }
}

/** 启用、暂停定时任务 */
async function handleStatusChange(item: AiAutomationRespVO) {
  const enable = item.status !== CommonStatusEnum.ENABLE
  try {
    await dialog.confirm({
      title: '提示',
      msg: enable
        ? `确认要启用任务【${item.name}】吗？启用后按 Cron 定时执行。`
        : `确认要暂停任务【${item.name}】吗？暂停后不再定时执行，仍可以手动执行一次。`,
    })
  } catch {
    return
  }
  await updateAutomationStatus(item.id, enable ? CommonStatusEnum.ENABLE : CommonStatusEnum.DISABLE)
  toast.success('修改成功')
  handleRefresh()
}

/** 删除定时任务 */
async function handleDelete(item: AiAutomationRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: `是否确认删除任务【${item.name}】？执行日志会一起删除。` })
  } catch {
    return
  }
  await deleteAutomation(item.id)
  toast.success('删除成功')
  handleRefresh()
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:automation:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:automation:reload', handleRefresh)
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

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 任务列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无定时任务"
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
              <view class="mt-8rpx flex flex-wrap items-center gap-12rpx text-24rpx text-[#999]">
                <dict-tag :type="DICT_TYPE.AI_AUTOMATION_TARGET_TYPE" :value="item.targetType" />
                <text class="break-all">{{ item.targetName }}</text>
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.AI_AUTOMATION_STATUS" :value="item.status" />
          </view>
          <view v-if="item.description" class="line-clamp-2 mb-8rpx break-all text-24rpx text-[#999]">
            {{ item.description }}
          </view>
          <view class="break-all text-24rpx text-[#666]">
            CRON 表达式：{{ item.cronExpression }}
          </view>
          <view class="mt-8rpx break-all text-24rpx text-[#666]">
            推送渠道：{{ item.notifyChannelName }}
          </view>
          <view class="mt-8rpx flex flex-wrap items-center gap-12rpx text-24rpx text-[#666]">
            <text>最近执行：{{ formatDateTime(item.lastExecuteTime) }}</text>
            <dict-tag :type="DICT_TYPE.AI_AUTOMATION_LOG_STATUS" :value="item.lastExecuteStatus" />
          </view>
          <view class="mt-8rpx text-24rpx text-[#666]">
            下次触发：{{ formatDateTime(item.nextExecuteTime) }}
          </view>
          <!-- 操作：执行一次、执行日志、编辑、启用 / 暂停、删除 -->
          <view
            v-if="hasAccessByCodes(['ai1:automation:execute', 'ai1:automation:query', 'ai1:automation:update', 'ai1:automation:delete'])"
            class="mt-16rpx flex flex-wrap justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx"
          >
            <wd-button
              v-if="hasAccessByCodes(['ai1:automation:execute'])"
              size="small"
              variant="plain"
              :loading="executingId === item.id"
              @click="handleExecute(item)"
            >
              执行一次
            </wd-button>
            <wd-button v-if="hasAccessByCodes(['ai1:automation:query'])" size="small" variant="plain" @click="handleLog(item)">
              执行日志
            </wd-button>
            <template v-if="hasAccessByCodes(['ai1:automation:update'])">
              <wd-button size="small" variant="plain" @click="handleForm(item)">
                编辑
              </wd-button>
              <wd-button
                size="small"
                variant="plain"
                :type="item.status === CommonStatusEnum.ENABLE ? 'warning' : 'success'"
                @click="handleStatusChange(item)"
              >
                {{ item.status === CommonStatusEnum.ENABLE ? '暂停' : '启用' }}
              </wd-button>
            </template>
            <wd-button v-if="hasAccessByCodes(['ai1:automation:delete'])" size="small" variant="plain" type="danger" @click="handleDelete(item)">
              删除
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['ai1:automation:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm()"
    />
  </view>
</template>
