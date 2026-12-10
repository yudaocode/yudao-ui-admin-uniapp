<!-- 频道列表页 -->
<script lang="ts" setup>
import type { ImChannelPageReqVO, ImChannelRespVO } from '@/api/im/manager/channel'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getManagerChannelPage } from '@/api/im/manager/channel'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<ImChannelRespVO[]>([])
const pagingRef = ref<ZPagingRef<ImChannelRespVO>>()
const queryParams = ref<ImChannelPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询频道列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getManagerChannelPage({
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
function handleQuery(data?: ImChannelPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增频道 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-im/manager/channel/form/index',
  })
}

/** 查看频道详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-im/manager/channel/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('im:manager:channel:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('im:manager:channel:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="频道"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 频道列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无频道数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="flex items-center gap-20rpx p-24rpx">
            <wd-img
              v-if="item.avatar"
              :src="item.avatar"
              width="88rpx"
              height="88rpx"
              radius="12rpx"
              mode="aspectFill"
            />
            <view v-else class="h-88rpx w-88rpx flex items-center justify-center rounded-12rpx bg-[#f0f2f5] text-24rpx text-[#bbb]">
              无
            </view>
            <view class="min-w-0 flex-1">
              <view class="flex items-center justify-between">
                <text class="line-clamp-1 flex-1 text-32rpx text-[#333] font-semibold">{{ item.name || '-' }}</text>
                <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
              </view>
              <view class="mt-10rpx text-26rpx text-[#999]">
                编码：{{ item.code || '-' }} · 排序 {{ item.sort ?? 0 }}
              </view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['im:manager:channel:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
