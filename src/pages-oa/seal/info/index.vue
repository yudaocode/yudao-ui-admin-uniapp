<!-- 印章列表页 -->
<script lang="ts" setup>
import type { OaSealPageReqVO, OaSealRespVO } from '@/api/oa/seal'
import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getSealPage } from '@/api/oa/seal'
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
const list = ref<OaSealRespVO[]>([])
const pagingRef = ref<ZPagingRef<OaSealRespVO>>()
const queryParams = ref<OaSealPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getSealPage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索按钮操作 */
function handleQuery(data?: OaSealPageReqVO) {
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

/** 新增印章 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-oa/seal/info/form/index',
  })
}

/** 查看详情 */
function handleDetail(item: OaSealRespVO) {
  uni.navigateTo({
    url: `/pages-oa/seal/info/detail/index?id=${item.id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('oa:seal:reload', reload)
})

/** 卸载 */
onUnload(() => {
  uni.$off('oa:seal:reload', reload)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="印章信息"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 印章列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无印章数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx"
          @click="handleDetail(item)"
        >
          <view class="mb-16rpx flex items-center justify-between gap-12rpx">
            <text class="line-clamp-1 min-w-0 flex-1 text-32rpx text-[#333] font-semibold">{{ item.name || item.no }}</text>
            <dict-tag :type="DICT_TYPE.OA_SEAL_STATUS" :value="item.status" />
          </view>
          <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">印章编码：</text>
            <text>{{ item.no }}</text>
          </view>
          <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
            <dict-tag :type="DICT_TYPE.OA_SEAL_TYPE" :value="item.type" />
            <dict-tag class="ml-16rpx" :type="DICT_TYPE.OA_SEAL_CATEGORY" :value="item.category" />
          </view>
          <view class="flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">保管人：</text>
            <text>{{ item.keeperName }}</text>
            <text class="ml-16rpx mr-8rpx text-[#999]">所属部门：</text>
            <text class="line-clamp-1 min-w-0 flex-1">{{ item.deptName }}</text>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['oa:seal:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
