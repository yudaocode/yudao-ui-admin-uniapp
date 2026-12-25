<!-- 商品分类树表页 -->
<script lang="ts" setup>
import type { ProductCategoryListReqVO, ProductCategoryRespVO } from '@/api/mall/product/category'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { getCategoryList } from '@/api/mall/product/category'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { findChildren, handleTree } from '@/utils/tree'

import Breadcrumb from './modules/breadcrumb.vue'
import SearchForm from './modules/search-form.vue'

/** 由 handleTree 组装 children 的分类树节点 */
interface CategoryTreeNode extends ProductCategoryRespVO {
  children?: CategoryTreeNode[]
}

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const loading = ref(false)
const list = ref<CategoryTreeNode[]>([]) // 完整分类列表（树形）
const queryParams = ref<ProductCategoryListReqVO>({})
const currentParentId = ref(0)
const breadcrumbRef = ref<InstanceType<typeof Breadcrumb>>()
const currentList = computed(() => currentParentId.value === 0
  ? list.value
  : findChildren(list.value, currentParentId.value)) // 当前层级分类
const canCreate = computed(() => currentParentId.value === 0
  || list.value.find(item => item.id === currentParentId.value)?.status === CommonStatusEnum.ENABLE) // 上级分类停用时不能新增下级

/** 返回上一页或上一层级 */
function handleBack() {
  if (!breadcrumbRef.value?.back()) {
    navigateBackPlus()
  }
}

/** 进入子分类层级 */
function handleEnterChildren(item: ProductCategoryRespVO) {
  breadcrumbRef.value?.enter({ id: item.id!, name: item.name })
}

/** 查询分类列表 */
async function getList() {
  loading.value = true
  try {
    const data = await getCategoryList({ ...queryParams.value })
    list.value = handleTree(data) as CategoryTreeNode[]
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery(data?: ProductCategoryListReqVO) {
  queryParams.value = { ...data }
  currentParentId.value = 0
  breadcrumbRef.value?.reset()
  getList()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增分类：在子层级新增时预填当前上级分类 */
function handleForm() {
  const parentId = currentParentId.value
  uni.navigateTo({
    url: parentId === 0 ? '/pages-mall/product/category/form/index' : `/pages-mall/product/category/form/index?parentId=${parentId}`,
  })
}

/** 查看商品分类详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/product/category/detail/index?id=${id}` })
}

/** 查看该分类下的商品 */
function handleViewSpu(item: ProductCategoryRespVO) {
  uni.navigateTo({ url: `/pages-mall/product/spu/index?categoryId=${item.id}` })
}

/** 初始化 */
onMounted(() => {
  getList()
  uni.$on('mall:product-category:reload', getList)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:product-category:reload', getList)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="商品分类"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 面包屑导航（按层级钻取） -->
    <Breadcrumb ref="breadcrumbRef" v-model="currentParentId" root-name="全部分类" />

    <!-- 当前层级分类列表 -->
    <scroll-view scroll-y class="min-h-0 flex-1">
      <view class="p-24rpx">
        <view
          v-for="item in currentList"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="flex items-start gap-20rpx">
            <view v-if="item.picUrl" class="shrink-0">
              <wd-img :src="item.picUrl" width="112rpx" height="112rpx" radius="8rpx" mode="aspectFill" />
            </view>
            <view class="min-w-0 flex-1">
              <view class="mb-12rpx flex items-start justify-between gap-16rpx">
                <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                  {{ item.name }}
                </view>
                <dict-tag v-if="item.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
              </view>
              <view class="text-26rpx text-[#666]">
                排序：{{ item.sort }}
              </view>
            </view>
          </view>

          <!-- 子分类 / 查看商品 入口 -->
          <view
            v-if="item.children?.length || (item.parentId > 0 && hasAccessByCodes(['product:spu:query']))"
            class="mt-16rpx flex items-center justify-end gap-32rpx border-t border-[#f0f0f0] pt-16rpx"
          >
            <view v-if="item.children?.length" class="flex items-center" @click.stop="handleEnterChildren(item)">
              <text class="text-26rpx text-[#1890ff]">子分类 ({{ item.children.length }})</text>
              <wd-icon name="arrow-right" size="12px" color="#1890ff" />
            </view>
            <!-- 商品只能挂在二级分类下 -->
            <view
              v-if="item.parentId > 0 && hasAccessByCodes(['product:spu:query'])"
              class="flex items-center"
              @click.stop="handleViewSpu(item)"
            >
              <text class="text-26rpx text-[#1890ff]">查看商品</text>
              <wd-icon name="arrow-right" size="12px" color="#1890ff" />
            </view>
          </view>
        </view>

        <!-- 空状态 -->
        <view v-if="!loading && currentList.length === 0" class="py-100rpx text-center">
          <wd-empty icon="content" tip="暂无分类数据" />
        </view>
      </view>
    </scroll-view>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="canCreate && hasAccessByCodes(['product:category:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
