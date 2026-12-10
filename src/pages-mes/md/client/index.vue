<!-- 客户列表页 -->
<script lang="ts" setup>
import type { MesMdClientPageReqVO, MesMdClientRespVO } from '@/api/mes/md/client'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getClientPage } from '@/api/mes/md/client'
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
const list = ref<MesMdClientRespVO[]>([])
const pagingRef = ref<ZPagingRef<MesMdClientRespVO>>()
const queryParams = ref<MesMdClientPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-statistics/mes/home/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getClientPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: MesMdClientPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增客户 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mes/md/client/form/index' })
}

/** 查看客户详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mes/md/client/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mes:md:client:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mes:md:client:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="客户"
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
      empty-view-text="暂无客户数据"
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
            <view class="mb-16rpx flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                {{ item.name || '-' }}
              </view>
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </view>
            <view class="text-26rpx text-[#666] space-y-8rpx">
              <view>编码：{{ item.code || '-' }}</view>
              <view v-if="item.nickname">
                简称：{{ item.nickname }}
              </view>
              <view class="flex items-center">
                <text class="mr-8rpx">类型：</text>
                <dict-tag v-if="item.type != null" :type="DICT_TYPE.MES_CLIENT_TYPE" :value="item.type" />
                <text v-else>-</text>
              </view>
              <view>电话：{{ item.telephone || '-' }}</view>
              <view v-if="item.remark">
                备注：{{ item.remark }}
              </view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['mes:md-client:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
