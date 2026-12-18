<!-- 公告列表页 -->
<script lang="ts" setup>
import type { OaAnnouncementPageReqVO, OaAnnouncementRespVO } from '@/api/oa/announcement'
import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getPublishedAnnouncementPage } from '@/api/oa/announcement'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from '../components/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<OaAnnouncementRespVO[]>([])
const pagingRef = ref<ZPagingRef<OaAnnouncementRespVO>>()
const queryParams = ref<OaAnnouncementPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const params = {
      ...queryParams.value,
      pageNo,
      pageSize,
    }
    const data = await getPublishedAnnouncementPage(params)
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索按钮操作 */
function handleQuery(data?: OaAnnouncementPageReqVO) {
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

/** 新增公告 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-oa/announcement/form/index',
  })
}

/** 查看详情 */
function handleDetail(item: OaAnnouncementRespVO) {
  uni.navigateTo({
    url: `/pages-oa/announcement/detail/index?id=${item.id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('oa:announcement:reload', reload)
})

/** 卸载 */
onUnload(() => {
  uni.$off('oa:announcement:reload', reload)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="我发布的"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 公告列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无公告数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white"
          @click="handleDetail(item)"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-center justify-between">
              <view class="flex items-center gap-12rpx">
                <wd-tag v-if="item.top" type="danger" plain>
                  置顶
                </wd-tag>
                <text class="line-clamp-1 text-32rpx text-[#333] font-semibold">{{ item.title }}</text>
              </view>
              <dict-tag :type="DICT_TYPE.OA_PRIORITY" :value="item.priority" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">公告类型：</text>
              <dict-tag :type="DICT_TYPE.OA_ANNOUNCEMENT_TYPE" :value="item.type" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">所属部门：</text>
              <text class="line-clamp-1">{{ item.publisherDeptName }}</text>
            </view>
            <view class="flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">发布时间：</text>
              <text>{{ formatDateTime(item.createTime) }}</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['oa:announcement:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
