<script lang="ts" setup>
import type { TenantPageReqVO, TenantRespVO } from '@/api/system/tenant'
import type { TenantPackageSimpleRespVO } from '@/api/system/tenant/package'

import { onMounted, onUnmounted, ref } from 'vue'

import { getTenantPage } from '@/api/system/tenant'
import { getSimpleTenantPackageList } from '@/api/system/tenant/package'
import { useAccess } from '@/hooks/useAccess'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import TenantSearchForm from './tenant-search-form.vue'

const { hasAccessByCodes } = useAccess()
const list = ref<TenantRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<TenantRespVO>>() // 分页组件引用
const queryParams = ref<TenantPageReqVO>({}) // 查询参数
const packageList = ref<TenantPackageSimpleRespVO[]>([]) // 租户套餐精简列表，用于显示套餐名

/** 加载租户套餐精简列表 */
async function loadPackageList() {
  packageList.value = await getSimpleTenantPackageList()
}

/** 获取租户套餐名称 */
function getPackageName(packageId?: number) {
  if (packageId === 0) {
    return '系统租户'
  }
  const pkg = packageList.value.find(item => item.id === packageId)
  return pkg?.name || '-'
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getTenantPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: TenantPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增租户 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-system/tenant/tenant/form/index',
  })
}

/** 查看租户详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-system/tenant/tenant/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(async () => {
  await loadPackageList()
  uni.$on('system:tenant:reload', handleRefresh)
})

/** 卸载 */
onUnmounted(() => {
  uni.$off('system:tenant:reload', handleRefresh)
})
</script>

<template>
  <view class="h-full min-h-0 flex flex-col">
    <!-- 搜索 -->
    <TenantSearchForm @search="handleQuery" @reset="handleReset" />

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
      empty-view-text="暂无租户数据"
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
              <view class="text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">联系人：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.contactName || '-' }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">租户套餐：</text>
              <text>{{ getPackageName(item.packageId) }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">联系手机：</text>
              <text>{{ item.contactMobile || '-' }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">账号额度：</text>
              <text>{{ item.accountCount }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">过期时间：</text>
              <text>{{ formatDateTime(item.expireTime) }}</text>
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
      v-if="hasAccessByCodes(['system:tenant:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
