<!-- 我的工具列表页：新增、编辑（表单内试运行）、删除；公开工具在「工具市场」浏览 -->
<script lang="ts" setup>
import type { AiToolPageReqVO, AiToolRespVO } from '@/api/ai1/tool'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteToolMy, getToolMyPage } from '@/api/ai1/tool'
import { useAccess } from '@/hooks/useAccess'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'
import { navigateBackPlus } from '@/utils'
import { AiScriptTypeEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from './components/search-form.vue'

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

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getToolMyPage({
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

/** 新增工具 */
function handleCreate() {
  uni.navigateTo({ url: '/pages-ai1/tool/form/index' })
}

/** 编辑工具 */
function handleEdit(item: AiToolRespVO) {
  uni.navigateTo({ url: `/pages-ai1/tool/form/index?id=${item.id}` })
}

/** 删除工具 */
async function handleDelete(item: AiToolRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: `是否确认删除工具【${item.name}】？` })
  } catch {
    return
  }
  await deleteToolMy(item.id)
  toast.success('删除成功')
  handleRefresh()
}

/** 打开工具市场 */
function handleMarket() {
  uni.navigateTo({ url: '/pages-ai1/tool/market/index' })
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:tool:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:tool:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="工具配置"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 快捷操作：市场 -->
    <view class="flex shrink-0 px-24rpx pb-8rpx pt-16rpx">
      <wd-button class="flex-1" size="small" variant="plain" icon="store" @click="handleMarket">
        工具市场
      </wd-button>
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
              <view class="mt-8rpx break-all text-24rpx text-[#999] font-mono">
                {{ item.code }}<text v-if="item.version">
                  · v{{ item.version }}
                </text>
              </view>
            </view>
            <view class="flex shrink-0 flex-col items-end gap-8rpx">
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
              <dict-tag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="item.type" />
            </view>
          </view>
          <view class="break-all text-24rpx text-[#666]">
            实现：{{ item.type === AiScriptTypeEnum.BEAN ? item.beanName : '脚本代码' }}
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
          <view v-if="item.description" class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#999]">
            {{ item.description }}
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            创建时间：{{ formatDateTime(item.createTime) }}
          </view>
          <!-- 操作：编辑、删除 -->
          <view
            v-if="hasAccessByCodes(['ai1:tool:update', 'ai1:tool:delete'])"
            class="mt-16rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx"
          >
            <wd-button v-if="hasAccessByCodes(['ai1:tool:update'])" size="small" variant="plain" @click="handleEdit(item)">
              编辑
            </wd-button>
            <wd-button v-if="hasAccessByCodes(['ai1:tool:delete'])" size="small" type="danger" variant="plain" @click="handleDelete(item)">
              删除
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['ai1:tool:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleCreate"
    />
  </view>
</template>
