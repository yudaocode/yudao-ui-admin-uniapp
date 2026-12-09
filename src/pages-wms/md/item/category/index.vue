<!-- 商品分类树表页 -->
<script lang="ts" setup>
import type { WmsItemCategoryListReqVO, WmsItemCategoryRespVO } from '@/api/wms/md/item/category'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getItemCategoryList } from '@/api/wms/md/item/category'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { handleTree } from '@/utils/tree'

import SearchForm from './modules/search-form.vue'

type ItemCategoryListItem = WmsItemCategoryRespVO & { depth: number }
type ItemCategoryTreeItem = WmsItemCategoryRespVO & { children?: ItemCategoryTreeItem[] }

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<ItemCategoryListItem[]>([]) // 列表数据
const categoryList = ref<WmsItemCategoryRespVO[]>([]) // 原始分类列表
const pagingRef = ref<ZPagingRef<ItemCategoryListItem>>() // 分页组件引用
const queryParams = ref<WmsItemCategoryListReqVO>({}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载商品分类列表 */
async function queryList() {
  try {
    const data = await getItemCategoryList(queryParams.value)
    categoryList.value = data
    list.value = flattenCategoryTree(handleTree<ItemCategoryTreeItem>(data, 'id', 'parentId'))
    pagingRef.value?.completeByTotal(list.value, list.value.length)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data?: WmsItemCategoryListReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 获取分类名称 */
function getCategoryName(parentId?: number) {
  if (!parentId) {
    return '顶级分类'
  }
  return categoryList.value.find(item => item.id === parentId)?.name || '-'
}

/** 获取子分类数量 */
function getChildrenCount(id?: number) {
  if (!id) {
    return 0
  }
  return categoryList.value.filter(item => item.parentId === id).length
}

/** 展开分类树 */
function flattenCategoryTree(tree: ItemCategoryTreeItem[], depth = 0): ItemCategoryListItem[] {
  return tree.flatMap((item) => {
    const current = { ...item, depth }
    return [current, ...flattenCategoryTree(item.children || [], depth + 1)]
  })
}

/** 新增商品分类 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-wms/md/item/category/form/index',
  })
}

/** 新增下级商品分类 */
function handleAddChild(item: WmsItemCategoryRespVO) {
  uni.navigateTo({
    url: `/pages-wms/md/item/category/form/index?parentId=${item.id}`,
  })
}

/** 查看商品分类详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-wms/md/item/category/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('wms:item-category:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('wms:item-category:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="商品分类"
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
      :default-page-size="20"
      :refresher-enabled="true"
      :inside-more="true"
      empty-view-text="暂无商品分类数据"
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
            <view class="mb-16rpx flex items-center justify-between">
              <view class="min-w-0 flex-1 text-32rpx text-[#333] font-semibold" :style="{ paddingLeft: `${item.depth * 32}rpx` }">
                {{ item.name || '-' }}
              </view>
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">分类编号：</text>
              <text>{{ item.code || '-' }}</text>
            </view>
            <view class="flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">上级分类：</text>
              <text>{{ getCategoryName(item.parentId) }}</text>
            </view>
            <view class="grid grid-cols-2 mt-12rpx gap-12rpx text-24rpx text-[#999]">
              <text>排序：{{ item.sort ?? 0 }}</text>
              <text>子分类：{{ getChildrenCount(item.id) }}</text>
            </view>
            <view class="mt-12rpx text-24rpx text-[#999]">
              创建时间：{{ formatDateTime(item.createTime) || '-' }}
            </view>
            <view
              v-if="hasAccessByCodes(['wms:item-category:create'])"
              class="mt-18rpx flex justify-end"
            >
              <wd-button size="small" type="primary" variant="plain" @click.stop="handleAddChild(item)">
                新增下级
              </wd-button>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['wms:item-category:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
