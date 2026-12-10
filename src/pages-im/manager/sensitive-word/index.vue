<!-- 敏感词列表页 -->
<script lang="ts" setup>
import type { ImSensitiveWordPageReqVO, ImSensitiveWordRespVO } from '@/api/im/manager/sensitive-word'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getManagerSensitiveWordPage } from '@/api/im/manager/sensitive-word'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<ImSensitiveWordRespVO[]>([])
const pagingRef = ref<ZPagingRef<ImSensitiveWordRespVO>>()
const queryParams = ref<ImSensitiveWordPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询敏感词列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getManagerSensitiveWordPage({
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
function handleQuery(data?: ImSensitiveWordPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增敏感词 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-im/manager/sensitive-word/form/index',
  })
}

/** 查看敏感词详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-im/manager/sensitive-word/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('im:manager:sensitive-word:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('im:manager:sensitive-word:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="敏感词"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 敏感词列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无敏感词数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-center justify-between">
              <view class="line-clamp-1 flex-1 text-32rpx text-[#333] font-semibold">
                {{ item.word || '-' }}
              </view>
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </view>
            <view class="flex items-center text-26rpx text-[#999]">
              <text class="mr-8rpx">{{ item.creatorName || '系统' }}</text>
              <text>{{ formatDateTime(item.createTime) || '-' }}</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['im:manager:sensitive-word:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
