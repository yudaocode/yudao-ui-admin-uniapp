<!-- 学生列表页 -->
<script lang="ts" setup>
import type { Demo03StudentNormalPageReqVO, Demo03StudentNormalRespVO } from '@/api/infra/demo/demo03/normal'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getDemo03StudentPage } from '@/api/infra/demo/demo03/normal'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<Demo03StudentNormalRespVO[]>([])
const pagingRef = ref<ZPagingRef<Demo03StudentNormalRespVO>>()
const queryParams = ref<Demo03StudentNormalPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getDemo03StudentPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: Demo03StudentNormalPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增学生 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-infra/demo/demo03-normal/form/index',
  })
}

/** 查看学生详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-infra/demo/demo03-normal/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('infra:demo03-normal:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('infra:demo03-normal:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="学生（主子表标准）"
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
      empty-view-text="暂无学生数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="mb-12rpx flex items-center justify-between">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.name }}
            </view>
            <dict-tag class="ml-16rpx shrink-0" :type="DICT_TYPE.SYSTEM_USER_SEX" :value="item.sex" />
          </view>
          <view class="mb-6rpx truncate text-26rpx text-[#999]">
            {{ item.description }}
          </view>
          <view class="flex items-center justify-between text-24rpx text-[#999]">
            <text>出生：{{ formatDate(item.birthday) }}</text>
            <text>{{ formatDateTime(item.createTime) }}</text>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['infra:demo03-student:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
