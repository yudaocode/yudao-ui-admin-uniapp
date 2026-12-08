<template>
  <view class="h-full min-h-0 flex flex-col">
    <!-- 搜索组件 -->
    <UserSearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 三方用户列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无三方用户数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item)"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-center justify-between">
              <view class="text-32rpx text-[#333] font-semibold">
                {{ item.nickname || '-' }}
              </view>
              <dict-tag :type="DICT_TYPE.SYSTEM_SOCIAL_TYPE" :value="item.type" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">社交 openid：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.openid }}</text>
            </view>
            <view v-if="item.avatar" class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">头像：</text>
              <wd-img :src="item.avatar" width="60rpx" height="60rpx" mode="aspectFill" round enable-preview />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">创建时间：</text>
              <text>{{ formatDateTime(item.createTime) }}</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>

<script lang="ts" setup>
import type { SocialUserPageReqVO, SocialUserRespVO } from '@/api/system/social/user'
import { ref } from 'vue'
import { getSocialUserPage } from '@/api/system/social/user'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import UserSearchForm from './user-search-form.vue'

const list = ref<SocialUserRespVO[]>([]) // 列表数据
const pagingRef = ref<any>() // 分页组件引用
const queryParams = ref<SocialUserPageReqVO>({}) // 查询参数

/** 查询三方用户列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const params = {
      ...queryParams.value,
      pageNo,
      pageSize,
    }
    const data = await getSocialUserPage(params)
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索按钮操作 */
function handleQuery(data?: SocialUserPageReqVO) {
  queryParams.value = { ...data }
  reload()
}

/** 重置按钮操作 */
function handleReset() {
  handleQuery()
}

/** 重新加载 */
function reload() {
  pagingRef.value?.reload()
}

/** 查看详情 */
function handleDetail(item: SocialUserRespVO) {
  uni.navigateTo({
    url: `/pages-system/social/user/detail/index?id=${item.id}`,
  })
}
</script>
