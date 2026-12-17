<!-- 工具管理列表页：控制台只做预览和公开 / 不公开；新建、编辑、试运行在「工具配置」完成 -->
<script lang="ts" setup>
import type { AiToolPageReqVO, AiToolRespVO } from '@/api/ai1/tool'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'

import { getTool, getToolPage, updateToolPublicStatus } from '@/api/ai1/tool'
import { useAccess } from '@/hooks/useAccess'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'
import { navigateBackPlus } from '@/utils'
import { AiScriptTypeEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from '../components/search-form.vue'
import ToolPreviewPopup from '../components/tool-preview-popup.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const list = ref<AiToolRespVO[]>([])
const queryParams = ref<AiToolPageReqVO>({})
const pagingRef = ref<ZPagingRef<AiToolRespVO>>()
const previewVisible = ref(false)
const previewTool = ref<AiToolRespVO>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getToolPage({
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
function handleQuery(data?: AiToolPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置按钮操作 */
function handleReset() {
  handleQuery()
}

/** 预览：只读查看，含脚本代码，便于公开前审核 */
async function handlePreview(item: AiToolRespVO) {
  previewTool.value = await getTool(item.id)
  previewVisible.value = true
}

/** 公开 / 不公开 */
async function handlePublicStatus(item: AiToolRespVO) {
  const publicStatus = !item.publicStatus
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认要将工具【${item.name}】设为【${publicStatus ? '公开' : '不公开'}】吗？`,
    })
  } catch {
    return
  }
  await updateToolPublicStatus(item.id, publicStatus)
  toast.success('操作成功')
  handleRefresh()
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="工具管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm show-public-status @search="handleQuery" @reset="handleReset" />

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
      empty-view-text="暂无工具"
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
              <view class="mt-8rpx break-all text-24rpx text-[#999]">
                <text class="font-mono">{{ item.code }}</text> · 创建者：{{ item.userId ? `用户#${item.userId}` : '' }}
              </view>
            </view>
            <view class="flex shrink-0 flex-col items-end gap-8rpx">
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
              <wd-tag :type="item.publicStatus ? 'success' : 'default'" variant="light">
                {{ item.publicStatus ? '已公开' : '未公开' }}
              </wd-tag>
            </view>
          </view>
          <view class="flex items-center gap-12rpx text-24rpx text-[#666]">
            <dict-tag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="item.type" />
            <text class="min-w-0 flex-1 truncate">
              {{ item.type === AiScriptTypeEnum.BEAN ? item.beanName : '脚本代码' }}
            </text>
            <text v-if="item.version">v{{ item.version }}</text>
          </view>
          <view class="mt-8rpx flex items-center gap-12rpx text-24rpx text-[#666]">
            <text>调用前确认：</text>
            <wd-tag :type="item.needConfirm ? 'warning' : 'default'" variant="light">
              {{ item.needConfirm ? '需确认' : '直接调用' }}
            </wd-tag>
          </view>
          <view class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#999]">
            引用 Agent：{{ item.agentNames?.join('、') }}
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            创建时间：{{ formatDateTime(item.createTime) }}
          </view>
          <!-- 操作：预览、公开 / 不公开 -->
          <view
            v-if="hasAccessByCodes(['ai1:tool:query', 'ai1:tool:public'])"
            class="mt-16rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx"
          >
            <wd-button v-if="hasAccessByCodes(['ai1:tool:query'])" size="small" variant="plain" @click="handlePreview(item)">
              预览
            </wd-button>
            <wd-button
              v-if="hasAccessByCodes(['ai1:tool:public'])"
              size="small"
              :type="item.publicStatus ? 'warning' : 'success'"
              @click="handlePublicStatus(item)"
            >
              {{ item.publicStatus ? '不公开' : '公开' }}
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 只读预览 -->
    <ToolPreviewPopup v-model="previewVisible" :tool="previewTool" />
  </view>
</template>
