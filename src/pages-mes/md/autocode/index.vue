<!-- 编码规则列表页 -->
<script lang="ts" setup>
import type { MesMdAutoCodeRulePageReqVO, MesMdAutoCodeRuleRespVO } from '@/api/mes/md/auto-code/rule'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getAutoCodeRulePage } from '@/api/mes/md/auto-code/rule'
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
const list = ref<MesMdAutoCodeRuleRespVO[]>([])
const pagingRef = ref<ZPagingRef<MesMdAutoCodeRuleRespVO>>()
const queryParams = ref<MesMdAutoCodeRulePageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-statistics/mes/home/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const params = {
      ...queryParams.value,
      pageNo,
      pageSize,
    }
    const data = await getAutoCodeRulePage(params)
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
function handleQuery(data?: MesMdAutoCodeRulePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增编码规则 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-mes/md/autocode/form/index',
  })
}

/** 查看编码规则详情 */
function handleDetail(item: MesMdAutoCodeRuleRespVO) {
  if (!item.id) return
  uni.navigateTo({
    url: `/pages-mes/md/autocode/detail/index?id=${item.id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mes:md:autocode:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mes:md:autocode:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="MES 编码规则管理"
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
      empty-view-text="暂无编码规则数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item)"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-center justify-between gap-16rpx">
              <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                {{ item.code || '-' }}
              </view>
              <dict-tag v-if="item.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">规则名称：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.name || '-' }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">规则描述：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.description || '-' }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">最大长度：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.maxLength ?? '-' }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">是否补齐：</text>
              <dict-tag
                v-if="item.padded !== undefined"
                :type="DICT_TYPE.INFRA_BOOLEAN_STRING"
                :value="item.padded"
              />
              <text v-else>-</text>
            </view>
            <view class="flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">备注：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.remark || '-' }}</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['mes:auto-code-rule:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
