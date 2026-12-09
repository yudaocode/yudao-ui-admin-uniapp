<script lang="ts" setup>
import type { OAuth2ClientPageReqVO, OAuth2ClientRespVO } from '@/api/system/oauth2/client'

import { onMounted, onUnmounted, ref } from 'vue'

import { getOAuth2ClientPage } from '@/api/system/oauth2/client'
import { useAccess } from '@/hooks/useAccess'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import ClientSearchForm from './client-search-form.vue'

const { hasAccessByCodes } = useAccess()
const list = ref<OAuth2ClientRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<OAuth2ClientRespVO>>() // 分页组件引用
const queryParams = ref<OAuth2ClientPageReqVO>({}) // 查询参数

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getOAuth2ClientPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: OAuth2ClientPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增 OAuth2 客户端 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-system/oauth2/client/form/index',
  })
}

/** 查看 OAuth2 客户端详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-system/oauth2/client/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('system:oauth2-client:reload', handleRefresh)
})

/** 卸载 */
onUnmounted(() => {
  uni.$off('system:oauth2-client:reload', handleRefresh)
})
</script>

<template>
  <view class="h-full min-h-0 flex flex-col">
    <!-- 搜索组件 -->
    <ClientSearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 应用列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无应用数据"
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
              <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
              <dict-tag class="ml-16rpx shrink-0" :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">客户端编号：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.clientId }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">授权类型：</text>
              <dict-tag :type="DICT_TYPE.SYSTEM_OAUTH2_GRANT_TYPE" :value="item.authorizedGrantTypes" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">访问令牌有效期：</text>
              <text>{{ item.accessTokenValiditySeconds }} 秒</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">刷新令牌有效期：</text>
              <text>{{ item.refreshTokenValiditySeconds }} 秒</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">创建时间：</text>
              <text>{{ formatDateTime(item.createTime) }}</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['system:oauth2-client:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
