<!-- 群聊列表页 -->
<script lang="ts" setup>
import type { ImGroupManagerPageReqVO, ImGroupManagerRespVO } from '@/api/im/manager/group'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getManagerGroupPage } from '@/api/im/manager/group'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<ImGroupManagerRespVO[]>([])
const pagingRef = ref<ZPagingRef<ImGroupManagerRespVO>>()
const queryParams = ref<ImGroupManagerPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询群组列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getManagerGroupPage({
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
function handleQuery(data?: ImGroupManagerPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看群聊详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-im/manager/group/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('im:manager:group:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('im:manager:group:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="群组"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 群组列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无群组数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="flex gap-20rpx p-24rpx">
            <wd-img
              v-if="item.avatar"
              :src="item.avatar"
              width="88rpx"
              height="88rpx"
              radius="12rpx"
              mode="aspectFill"
            />
            <view v-else class="h-88rpx w-88rpx flex items-center justify-center rounded-12rpx bg-[#f0f2f5] text-24rpx text-[#bbb]">
              群
            </view>
            <view class="min-w-0 flex-1">
              <view class="flex items-center justify-between">
                <text class="line-clamp-1 flex-1 text-32rpx text-[#333] font-semibold">{{ item.name || '-' }}</text>
                <dict-tag :type="DICT_TYPE.IM_GROUP_STATUS" :value="item.status" />
              </view>
              <view class="mt-10rpx text-26rpx text-[#999]">
                群主：{{ item.ownerNickname || `用户 ${item.ownerUserId}` }} · {{ item.memberCount ?? 0 }} 人
              </view>
              <view v-if="item.banned || item.mutedAll" class="mt-10rpx flex flex-wrap gap-12rpx">
                <text v-if="item.banned" class="rounded-6rpx bg-[#fff1f0] px-12rpx py-4rpx text-22rpx text-[#f5222d]">已封禁</text>
                <text v-if="item.mutedAll" class="rounded-6rpx bg-[#fff7e6] px-12rpx py-4rpx text-22rpx text-[#fa8c16]">全员禁言</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
