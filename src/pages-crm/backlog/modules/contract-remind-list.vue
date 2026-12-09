<script lang="ts" setup>
import { ref } from 'vue'

import { getContractPage } from '@/api/crm/contract'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate } from '@/utils/date'

import BacklogFilter from './backlog-filter.vue'
import { buildDefaultFilters, CONTRACT_EXPIRY_TYPE } from './common'

const list = ref<Record<string, any>[]>([])
const pagingRef = ref<ZPagingRef<Record<string, any>>>()
const filters = [
  { prop: 'expiryType', label: '到期状态', options: CONTRACT_EXPIRY_TYPE },
]
const filterValues = ref<Record<string, any>>(buildDefaultFilters(filters))

/** 加载即将到期合同分页 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getContractPage({ pageNo, pageSize, sceneType: 1, ...filterValues.value })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 查看合同详情 */
function handleDetail(item: Record<string, any>) {
  uni.navigateTo({ url: `/pages-crm/contract/detail/index?id=${item.id}` })
}
</script>

<template>
  <view class="min-h-0 flex flex-1 flex-col">
    <BacklogFilter v-model="filterValues" :filters="filters" @change="handleRefresh" />
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无即将到期合同"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view v-for="item in list" :key="item.id" class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm" @click="handleDetail(item)">
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.name || '-' }}
            </view>
            <dict-tag v-if="item.auditStatus != null" :type="DICT_TYPE.CRM_AUDIT_STATUS" :value="item.auditStatus" />
          </view>
          <view v-if="item.no" class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">编号：</text>{{ item.no }}
          </view>
          <view v-if="item.customerName" class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">客户：</text>{{ item.customerName }}
          </view>
          <view v-if="item.endTime" class="text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">结束时间：</text>{{ formatDate(item.endTime) }}
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
