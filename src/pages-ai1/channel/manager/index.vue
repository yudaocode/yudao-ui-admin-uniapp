<!-- 渠道管理列表页（控制台）：查看所有用户的消息渠道，只能启用、停用；凭证由所有者在「消息渠道」维护 -->
<script lang="ts" setup>
import type { AiChannelPageReqVO, AiChannelRespVO } from '@/api/ai1/channel'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'

import { getChannelPage, updateChannelStatus } from '@/api/ai1/channel'
import { useAccess } from '@/hooks/useAccess'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'
import { navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from '../components/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const list = ref<AiChannelRespVO[]>([])
const queryParams = ref<AiChannelPageReqVO>({})
const pagingRef = ref<ZPagingRef<AiChannelRespVO>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getChannelPage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索列表 */
function handleQuery(data?: AiChannelPageReqVO) {
  queryParams.value = { ...data }
  pagingRef.value?.reload()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 启用、停用：停用后工作流、定时任务不再往它推送 */
async function handleStatusChange(item: AiChannelRespVO) {
  const status = item.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  try {
    await dialog.confirm({
      title: '提示',
      msg: status === CommonStatusEnum.ENABLE
        ? `确认要启用渠道【${item.name}】吗？`
        : `确认要停用渠道【${item.name}】吗？停用后工作流、定时任务不再往它推送，重新启用即恢复。`,
    })
  } catch {
    return
  }
  await updateChannelStatus(item.id, status)
  toast.success('修改成功')
  pagingRef.value?.reload()
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="渠道管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm show-status @search="handleQuery" @reset="handleReset" />

    <!-- 渠道列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无消息渠道"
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
                <dict-tag :type="DICT_TYPE.AI_CHANNEL_TYPE" :value="item.type" />
                <text>所属用户：{{ item.userNickname || (item.userId ? `用户#${item.userId}` : '') }}</text>
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view v-if="item.remark" class="line-clamp-2 break-all text-24rpx text-[#999]">
            {{ item.remark }}
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            创建时间：{{ formatDateTime(item.createTime) }}
          </view>
          <!-- 操作：启用 / 停用 -->
          <view
            v-if="hasAccessByCodes(['ai1:channel:manage'])"
            class="mt-16rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx"
          >
            <wd-button
              size="small"
              variant="plain"
              :type="item.status === CommonStatusEnum.ENABLE ? 'warning' : 'success'"
              @click="handleStatusChange(item)"
            >
              {{ item.status === CommonStatusEnum.ENABLE ? '停用' : '启用' }}
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
