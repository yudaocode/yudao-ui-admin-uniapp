<!-- 数据目的列表页 -->
<script lang="ts" setup>
import type { IotDataSinkPageReqVO, IotDataSinkRespVO } from '@/api/iot/rule/data/sink'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { getDataSinkPage } from '@/api/iot/rule/data/sink'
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
const tabIndex = ref(0)
const list = ref<IotDataSinkRespVO[]>([])
const pagingRef = ref<ZPagingRef<IotDataSinkRespVO>>()
const queryParams = ref<IotDataSinkPageReqVO>({})
const hasDataSinkAccess = computed(() => hasAccessByCodes(['iot:data-sink:query']))
const hasDataRuleAccess = computed(() => hasAccessByCodes(['iot:data-rule:query']))
const tabItems = computed(() => {
  const items: Array<{ key: string, title: string, url: string }> = []
  if (hasDataSinkAccess.value) {
    items.push({ key: 'sink', title: '数据目的', url: '/pages-iot/rule/data/sink/index' })
  }
  if (hasDataRuleAccess.value) {
    items.push({ key: 'rule', title: '数据规则', url: '/pages-iot/rule/data/rule/index' })
  }
  return items
}) // 有权限的 tab

/** Tab 切换 */
function handleTabChange({ index }: { index: number }) {
  const tab = tabItems.value[index]
  if (tab?.key === 'rule') {
    uni.redirectTo({ url: tab.url })
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  if (!hasDataSinkAccess.value) {
    pagingRef.value?.completeByTotal([], 0)
    return
  }
  try {
    const data = await getDataSinkPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: IotDataSinkPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增数据目的 */
function handleForm() {
  uni.navigateTo({ url: '/pages-iot/rule/data/sink/form/index' })
}

/** 查看数据目的详情 */
function handleDetail(id?: number) {
  uni.navigateTo({ url: `/pages-iot/rule/data/sink/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  if (!hasDataSinkAccess.value && hasDataRuleAccess.value) {
    uni.redirectTo({ url: '/pages-iot/rule/data/rule/index' })
    return
  }
  uni.$on('iot:data-sink:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('iot:data-sink:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar title="数据流转" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- Tab 切换 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" shrink @change="handleTabChange">
        <wd-tab v-for="item in tabItems" :key="item.key" :title="item.title" />
      </wd-tabs>
    </view>

    <template v-if="hasDataSinkAccess">
      <!-- 搜索组件 -->
      <SearchForm @search="handleQuery" @reset="handleReset" />

      <!-- 数据目的列表 -->
      <z-paging
        ref="pagingRef"
        v-model="list"
        :fixed="false"
        class="min-h-0 flex-1"
        :default-page-size="10"
        :refresher-enabled="true"
        :inside-more="true"
        :loading-more-default-as-loading="true"
        empty-view-text="暂无数据目的数据"
        @query="queryList"
      >
        <view class="p-24rpx">
          <view v-for="item in list" :key="item.id" class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm" @click="handleDetail(item.id)">
            <view class="mb-16rpx flex items-center justify-between gap-16rpx">
              <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
              <view class="shrink-0">
                <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
              </view>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">目的类型：</text>
              <dict-tag :type="DICT_TYPE.IOT_DATA_SINK_TYPE_ENUM" :value="item.type" />
            </view>
            <view class="mb-12rpx text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">描述：</text>{{ item.description || '-' }}
            </view>
            <view class="text-24rpx text-[#999]">
              创建时间：{{ formatDateTime(item.createTime) || '-' }}
            </view>
          </view>
        </view>
      </z-paging>
    </template>
    <view v-else class="flex flex-1 items-center justify-center">
      <wd-empty icon="content" tip="暂无数据目的权限" />
    </view>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['iot:data-sink:create']) && hasDataSinkAccess"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
