<!-- 装修模板列表页 -->
<script lang="ts" setup>
import type { DiyTemplatePageReqVO, DiyTemplateRespVO } from '@/api/mall/promotion/diy/template'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getDiyTemplatePage } from '@/api/mall/promotion/diy/template'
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
const list = ref<DiyTemplateRespVO[]>([])
const pagingRef = ref<ZPagingRef<DiyTemplateRespVO>>()
const queryParams = ref<DiyTemplatePageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getDiyTemplatePage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: DiyTemplatePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增装修模板 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mall/promotion/diy/template/form/index' })
}

/** 查看装修模板详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/promotion/diy/template/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mall:promotion-diy-template:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-diy-template:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="装修模板"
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
      empty-view-text="暂无装修模板数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="mb-16rpx flex items-start gap-16rpx">
            <view v-if="item.previewPicUrls?.[0]" class="shrink-0">
              <wd-img :src="item.previewPicUrls[0]" width="112rpx" height="112rpx" radius="8rpx" mode="aspectFill" />
            </view>
            <view class="min-w-0 flex-1">
              <view class="mb-8rpx flex items-start justify-between gap-16rpx">
                <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                  {{ item.name || '-' }}
                </view>
                <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="!!item.used" />
              </view>
              <view class="truncate text-26rpx text-[#999]">
                {{ item.remark || '暂无备注' }}
              </view>
            </view>
          </view>

          <view class="flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">使用时间：</text>
            <text>{{ formatDateTime(item.usedTime) || '-' }}</text>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['promotion:diy-template:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
