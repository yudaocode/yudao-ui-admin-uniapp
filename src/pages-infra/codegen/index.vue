<!-- 代码生成列表页 -->
<script lang="ts" setup>
import type { CodegenTablePageReqVO, CodegenTableRespVO } from '@/api/infra/codegen'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getCodegenTablePage } from '@/api/infra/codegen'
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
const list = ref<CodegenTableRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<CodegenTableRespVO>>() // 分页组件引用
const queryParams = ref<CodegenTablePageReqVO>({}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getCodegenTablePage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: CodegenTablePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看代码生成详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-infra/codegen/detail/index?id=${id}`,
  })
}

/** 导入表 */
function handleImport() {
  uni.navigateTo({
    url: '/pages-infra/codegen/import/index',
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('infra:codegen:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('infra:codegen:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="代码生成"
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
      empty-view-text="暂无代码生成数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="mb-16rpx flex items-center justify-between">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.tableName }}
            </view>
            <dict-tag class="ml-16rpx shrink-0" :type="DICT_TYPE.INFRA_CODEGEN_TEMPLATE_TYPE" :value="item.templateType" />
          </view>
          <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">表描述：</text>
            <text class="min-w-0 flex-1 truncate">{{ item.tableComment }}</text>
          </view>
          <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">实体类：</text>
            <text class="min-w-0 flex-1 truncate">{{ item.className }}</text>
          </view>
          <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">模块/业务：</text>
            <text class="min-w-0 flex-1 truncate">{{ item.moduleName }} / {{ item.businessName }}</text>
          </view>
          <view class="flex items-center justify-between text-28rpx text-[#666]">
            <view class="flex items-center">
              <text class="mr-8rpx shrink-0 text-[#999]">场景：</text>
              <dict-tag :type="DICT_TYPE.INFRA_CODEGEN_SCENE" :value="item.scene" />
            </view>
            <text class="text-24rpx text-[#999]">{{ formatDateTime(item.createTime) }}</text>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 导入按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['infra:codegen:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleImport"
    />
  </view>
</template>
