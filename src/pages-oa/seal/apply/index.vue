<!-- 用印申请列表页 -->
<script lang="ts" setup>
import type { OaSealApplyPageReqVO, OaSealApplyRespVO } from '@/api/oa/seal/apply'
import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getSealApplyPage } from '@/api/oa/seal/apply'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { BpmProcessInstanceStatus, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<OaSealApplyRespVO[]>([])
const pagingRef = ref<ZPagingRef<OaSealApplyRespVO>>()
const queryParams = ref<OaSealApplyPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getSealApplyPage({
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
function handleQuery(data?: OaSealApplyPageReqVO) {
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

/** 新增申请 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-oa/seal/apply/form/index',
  })
}

/** 查看详情 */
function handleDetail(item: OaSealApplyRespVO) {
  uni.navigateTo({
    url: `/pages-oa/seal/apply/detail/index?id=${item.id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('oa:seal-apply:reload', reload)
})

/** 卸载 */
onUnload(() => {
  uni.$off('oa:seal-apply:reload', reload)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="用印申请"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 申请列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无用印申请"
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
            <text class="line-clamp-1 min-w-0 flex-1 text-32rpx text-[#333] font-semibold">{{ item.no }}</text>
            <text v-if="item.status === BpmProcessInstanceStatus.NOT_START" class="shrink-0 text-24rpx text-[#999]">未提交</text>
            <dict-tag v-else :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="item.status" />
          </view>
          <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">印章：</text>
            <text class="line-clamp-1 min-w-0 flex-1">{{ item.sealName }}</text>
            <text v-if="item.urgent" class="shrink-0 text-24rpx text-[#ee0a24]">紧急</text>
          </view>
          <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
            <dict-tag :type="DICT_TYPE.OA_SEAL_APPLY_TYPE" :value="item.type" />
            <dict-tag class="ml-16rpx" :type="DICT_TYPE.OA_SEAL_USE_MODE" :value="item.mode" />
            <dict-tag class="ml-16rpx" :type="DICT_TYPE.OA_SEAL_USE_STATUS" :value="item.useStatus" />
          </view>
          <view class="flex items-center justify-between text-24rpx text-[#999]">
            <text>{{ item.userName }} · {{ item.deptName }}</text>
            <text>{{ formatDateTime(item.createTime) }}</text>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['oa:seal-apply:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
