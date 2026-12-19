<!-- 产品分类树表页 -->
<script lang="ts" setup>
import type { ErpProductCategoryListReqVO, ErpProductCategoryRespVO } from '@/api/erp/product/category'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { getProductCategoryList } from '@/api/erp/product/category'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { findChildren, handleTree } from '@/utils/tree'

import Breadcrumb from './modules/breadcrumb.vue'
import SearchForm from './modules/search-form.vue'

/** 产品分类树节点（前端构造的 children） */
type ProductCategoryNode = ErpProductCategoryRespVO & { children?: ProductCategoryNode[] }

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const loading = ref(false)
const list = ref<ProductCategoryNode[]>([])
const currentParentId = ref(0)
const breadcrumbRef = ref<InstanceType<typeof Breadcrumb>>()
const queryParams = ref<ErpProductCategoryListReqVO>({}) // 已生效搜索条件
const currentList = computed(() => {
  if (currentParentId.value === 0) {
    return list.value.filter(item => (item.parentId ?? 0) === 0)
  }
  return findChildren(list.value, currentParentId.value)
}) // 当前层级展示的分类列表

/** 返回上一页或上一层级 */
function handleBack() {
  if (!breadcrumbRef.value?.back()) {
    navigateBackPlus()
  }
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProductCategoryList(queryParams.value)
    list.value = handleTree(data || [])
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery(data?: ErpProductCategoryListReqVO) {
  queryParams.value = { ...data }
  currentParentId.value = 0
  breadcrumbRef.value?.reset()
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增产品分类 */
function handleForm() {
  const parentId = currentParentId.value
  uni.navigateTo({
    url: parentId === 0 ? '/pages-erp/product/category/form/index' : `/pages-erp/product/category/form/index?parentId=${parentId}`,
  })
}

/** 查看产品分类详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-erp/product/category/detail/index?id=${id}`,
  })
}

/** 进入子分类层级 */
function handleEnterChildren(item: ProductCategoryNode) {
  if (!item.id) {
    return
  }
  breadcrumbRef.value?.enter({ id: item.id, name: item.name })
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
  uni.$on('erp:product-category:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('erp:product-category:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="产品分类"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 面包屑导航 -->
    <Breadcrumb ref="breadcrumbRef" v-model="currentParentId" />

    <!-- 列表 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <view class="p-24rpx">
        <view
          v-for="item in currentList"
          :key="item.id"
          class="erp-list-card relative mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="p-24rpx">
            <view class="flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1">
                <view class="mb-12rpx flex items-center">
                  <view class="mr-16rpx h-48rpx w-48rpx flex shrink-0 items-center justify-center rounded-8rpx bg-[#13c2c2]">
                    <wd-icon name="folder" size="20px" color="#fff" />
                  </view>
                  <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                    {{ item.name }}
                  </view>
                </view>
                <view class="text-26rpx text-[#666] space-y-8rpx">
                  <view>分类编码：{{ item.code }}</view>
                  <view>排序：{{ item.sort }}</view>
                  <view class="flex items-center">
                    <text class="mr-8rpx">状态：</text>
                    <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
                  </view>
                </view>
              </view>
              <view
                v-if="item.children && item.children.length > 0"
                class="mt-4rpx flex shrink-0 items-center"
                @click.stop="handleEnterChildren(item)"
              >
                <text class="text-24rpx text-[#13c2c2]">子分类({{ item.children.length }})</text>
                <wd-icon name="arrow-right" size="12px" color="#13c2c2" />
              </view>
            </view>
          </view>
        </view>

        <!-- 空状态 -->
        <view v-if="!loading && currentList.length === 0" class="py-100rpx text-center">
          <wd-empty icon="content" tip="暂无产品分类数据" />
        </view>
      </view>
    </scroll-view>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['erp:product-category:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
