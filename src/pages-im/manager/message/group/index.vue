<!-- 群聊消息列表页 -->
<script lang="ts" setup>
import type { ImGroupMessageManagerPageReqVO, ImGroupMessageManagerRespVO } from '@/api/im/manager/message/group'

import { ref } from 'vue'

import { getManagerGroupMessagePage } from '@/api/im/manager/message/group'
import { getDictLabel } from '@/hooks/useDict'
import { getMessageSummary } from '@/pages-im/utils/conversation'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import SearchForm from './modules/search-form.vue'

const props = defineProps<{
  groupId?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<ImGroupMessageManagerRespVO[]>([])
const pagingRef = ref<ZPagingRef<ImGroupMessageManagerRespVO>>()
const queryParams = ref<ImGroupMessageManagerPageReqVO>({
  groupId: props.groupId ? parseId(props.groupId) : undefined,
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询群聊消息列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getManagerGroupMessagePage({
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
function handleQuery(data?: ImGroupMessageManagerPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery({
    groupId: props.groupId ? parseId(props.groupId) : undefined,
  })
}

/** 查看群聊消息详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-im/manager/message/group/detail/index?id=${id}`,
  })
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="群聊消息"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm
      :group-id="props.groupId ? parseId(props.groupId) : undefined"
      @search="handleQuery"
      @reset="handleReset"
    />

    <!-- 群聊消息列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无群聊消息数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="flex items-center justify-between">
            <view class="line-clamp-1 flex-1 text-30rpx text-[#333] font-semibold">
              {{ item.groupName || `群 ${item.groupId}` }}
            </view>
            <dict-tag :type="DICT_TYPE.IM_CONTENT_TYPE" :value="item.type" />
          </view>
          <view class="mt-8rpx text-26rpx text-[#999]">
            发送人：{{ item.senderNickname || `用户 ${item.senderId}` }}
          </view>
          <view class="line-clamp-2 mt-8rpx text-26rpx text-[#666]">
            {{ getMessageSummary(item.type, item.content) }}
          </view>
          <view class="mt-12rpx flex items-center justify-between text-24rpx text-[#999]">
            <text>{{ formatDateTime(item.sendTime) }}</text>
            <text>{{ getDictLabel(DICT_TYPE.IM_MESSAGE_STATUS, item.status) }}</text>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
