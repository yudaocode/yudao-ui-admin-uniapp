<!-- 用户列表页 -->
<script lang="ts" setup>
import type { UserPageReqVO, UserRespVO } from '@/api/system/user'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getUserPage } from '@/api/system/user'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<UserRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<UserRespVO>>() // 分页组件引用
const queryParams = ref<UserPageReqVO>({}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getUserPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: UserPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增用户 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-system/user/form/index',
  })
}

/** 查看用户详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-system/user/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('system:user:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('system:user:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="用户管理"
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
      empty-view-text="暂无用户数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white"
          @click="handleDetail(item.id)"
        >
          <view class="relative p-24rpx">
            <view class="absolute right-24rpx top-24rpx">
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </view>
            <view class="flex items-center gap-16rpx">
              <wd-img
                v-if="item.avatar"
                :src="item.avatar"
                :width="40"
                :height="40"
                mode="aspectFill"
                round
              />
              <view
                v-else
                class="h-80rpx w-80rpx flex items-center justify-center rounded-full bg-[#1890ff] text-32rpx text-white"
              >
                {{ (item.nickname || item.username)?.charAt(0) }}
              </view>
              <view>
                <view class="text-32rpx text-[#333] font-semibold">
                  {{ item.nickname || item.username }}
                </view>
                <view class="text-24rpx text-[#999]">
                  {{ item.deptName || '未分配部门' }}
                </view>
              </view>
            </view>
            <view v-if="item.loginDate" class="absolute bottom-24rpx right-24rpx text-22rpx text-[#999]">
              登录时间：{{ formatDate(item.loginDate) }}
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['system:user:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
