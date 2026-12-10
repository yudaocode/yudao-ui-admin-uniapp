<script lang="ts" setup>
import type { MemberSignInRecordPageReqVO, MemberSignInRecordRespVO } from '@/api/member/signin/record'

import { ref, watch } from 'vue'

import { getSignInRecordPage } from '@/api/member/signin/record'
import { formatDateTime } from '@/utils/date'

import SearchForm from '../../../signin/record/components/search-form.vue'

const props = defineProps<{
  userId?: number | any
}>()

const list = ref<MemberSignInRecordRespVO[]>([])
const pagingRef = ref<ZPagingRef<MemberSignInRecordRespVO>>()
const queryParams = ref<MemberSignInRecordPageReqVO>({})

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  if (!props.userId) {
    pagingRef.value?.complete([])
    return
  }
  try {
    const data = await getSignInRecordPage({
      ...queryParams.value,
      userId: props.userId,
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
function handleQuery(data?: MemberSignInRecordPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 监听会员变化，重新加载列表 */
watch(
  () => props.userId,
  () => handleRefresh(),
)
</script>

<template>
  <view class="min-h-0 flex flex-1 flex-col">
    <!-- 搜索组件 -->
    <SearchForm hide-user @search="handleQuery" @reset="handleReset" />

    <!-- 签到记录列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无签到记录"
      @query="queryList"
    >
      <view class="p-24rpx pb-160rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="mb-16rpx flex items-center justify-between">
            <view class="text-30rpx text-[#333] font-semibold">
              第 {{ item.day || 0 }} 天
            </view>
            <wd-tag :type="(item.point || 0) > 0 ? 'success' : 'danger'" variant="plain">
              {{ (item.point || 0) > 0 ? `+${item.point}` : item.point }}
            </wd-tag>
          </view>
          <view class="text-24rpx text-[#999]">
            {{ formatDateTime(item.createTime) || '-' }}
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
