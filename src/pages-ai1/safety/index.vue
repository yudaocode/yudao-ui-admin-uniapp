<!-- 内容安全列表页：管理员维护敏感词配置，Agent 开启敏感词过滤后选用 -->
<script lang="ts" setup>
import type { AiSensitiveWordConfigPageReqVO, AiSensitiveWordConfigRespVO } from '@/api/ai1/safety'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteSensitiveWordConfig, getSensitiveWordConfigPage, updateSensitiveWordConfigStatus } from '@/api/ai1/safety'
import { useAccess } from '@/hooks/useAccess'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'
import { navigateBackPlus } from '@/utils'
import { AiSensitiveWordActionEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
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
const list = ref<AiSensitiveWordConfigRespVO[]>([])
const queryParams = ref<AiSensitiveWordConfigPageReqVO>({})
const pagingRef = ref<ZPagingRef<AiSensitiveWordConfigRespVO>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getSensitiveWordConfigPage({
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
function handleQuery(data?: AiSensitiveWordConfigPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置按钮操作 */
function handleReset() {
  handleQuery()
}

/** 新增敏感词配置 */
function handleCreate() {
  uni.navigateTo({ url: '/pages-ai1/safety/form/index' })
}

/** 编辑敏感词配置 */
function handleEdit(item: AiSensitiveWordConfigRespVO) {
  uni.navigateTo({ url: `/pages-ai1/safety/form/index?id=${item.id}` })
}

/** 开启、停用：停用后 Agent 下拉不再显示，已选用的 Agent 不再过滤 */
async function handleStatusChange(item: AiSensitiveWordConfigRespVO, { value }: { value: boolean | number | string }) {
  const enable = value === CommonStatusEnum.ENABLE
  const status = enable ? CommonStatusEnum.ENABLE : CommonStatusEnum.DISABLE
  try {
    await dialog.confirm({
      title: '提示',
      msg: enable
        ? `确认要开启敏感词配置【${item.name}】吗？`
        : `确认要停用敏感词配置【${item.name}】吗？停用后 Agent 下拉不再显示，已选用的 Agent 不再过滤，重新开启即恢复。`,
    })
  } catch {
    return
  }
  await updateSensitiveWordConfigStatus(item.id, status)
  item.status = status
  toast.success('修改成功')
}

/** 删除敏感词配置：仍被 Agent 选用时由后端拒绝 */
async function handleDelete(item: AiSensitiveWordConfigRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: `是否确认删除敏感词配置【${item.name}】？` })
  } catch {
    return
  }
  await deleteSensitiveWordConfig(item.id)
  toast.success('删除成功')
  handleRefresh()
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:sensitive-word-config:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:sensitive-word-config:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="内容安全"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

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
      empty-view-text="暂无敏感词配置"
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
                :disabled="!hasAccessByCodes(['ai1:sensitive-word-config:update'])"
                @change="handleStatusChange(item, $event)"
              />
            </view>
          </view>
          <view class="flex flex-wrap items-center gap-12rpx text-24rpx text-[#666]">
            <dict-tag :type="DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY" :value="item.category" />
            <dict-tag :type="DICT_TYPE.AI_SENSITIVE_WORD_ACTION" :value="item.action" />
            <text>{{ item.words?.length ?? 0 }} 个词条</text>
          </view>
          <view v-if="item.action === AiSensitiveWordActionEnum.REPLACE" class="mt-8rpx break-all text-24rpx text-[#666]">
            替换文本：{{ item.replacement }}
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            更新时间：{{ formatDateTime(item.updateTime) }}
          </view>
          <!-- 操作：编辑、删除 -->
          <view
            v-if="hasAccessByCodes(['ai1:sensitive-word-config:update', 'ai1:sensitive-word-config:delete'])"
            class="mt-16rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx"
          >
            <wd-button v-if="hasAccessByCodes(['ai1:sensitive-word-config:update'])" size="small" variant="plain" @click="handleEdit(item)">
              编辑
            </wd-button>
            <wd-button v-if="hasAccessByCodes(['ai1:sensitive-word-config:delete'])" size="small" type="danger" variant="plain" @click="handleDelete(item)">
              删除
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['ai1:sensitive-word-config:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleCreate"
    />
  </view>
</template>
