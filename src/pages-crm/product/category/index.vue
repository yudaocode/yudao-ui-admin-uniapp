<!-- 产品分类树表页 -->
<script lang="ts" setup>
import type { CrmProductCategoryRespVO } from '@/api/crm/product/category'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { getProductCategoryList } from '@/api/crm/product/category'
import { useAccess } from '@/hooks/useAccess'
import { getTopPopupModalStyle, getTopPopupStyle, navigateBackPlus } from '@/utils'
import { findChildren, handleTree } from '@/utils/tree'

import Breadcrumb from './modules/breadcrumb.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const loading = ref(false)
const flatList = ref<CrmProductCategoryRespVO[]>([]) // 完整扁平分类列表
const list = ref<CrmProductCategoryRespVO[]>([])
const currentParentId = ref(0)
const breadcrumbRef = ref<InstanceType<typeof Breadcrumb>>()
const searchVisible = ref(false)
const searchName = ref('')
const queryName = ref('') // 已生效的搜索条件

const currentList = computed(() => {
  // 搜索态：扁平展示所有名称匹配的分类
  if (queryName.value) {
    return flatList.value.filter(item => item.name?.includes(queryName.value))
  }
  // 浏览态：按层级下钻
  if (currentParentId.value === 0) {
    return list.value.filter(item => (item.parentId ?? 0) === 0)
  }
  return findChildren(list.value, currentParentId.value)
}) // 当前层级展示的分类列表

/** 返回上一层级或上一页 */
function handleBack() {
  if (queryName.value || !breadcrumbRef.value?.back()) {
    navigateBackPlus()
  }
}

/** 刷新列表：无分页，一次性返回全部，前端构树 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProductCategoryList()
    flatList.value = data
    list.value = handleTree(data)
  } finally {
    loading.value = false
  }
}

/** 提交搜索条件 */
function handleSearch() {
  queryName.value = searchName.value
  searchVisible.value = false
  // 重置层级与面包屑
  currentParentId.value = 0
}

/** 重置搜索条件 */
function handleReset() {
  searchName.value = ''
  queryName.value = ''
  searchVisible.value = false
  currentParentId.value = 0
}

/** 新增产品分类 */
function handleForm() {
  const parentId = currentParentId.value
  uni.navigateTo({
    url: parentId === 0 ? '/pages-crm/product/category/form/index' : `/pages-crm/product/category/form/index?parentId=${parentId}`,
  })
}

/** 查看产品分类详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-crm/product/category/detail/index?id=${id}` })
}

/** 进入子分类层级 */
function handleEnterChildren(item: CrmProductCategoryRespVO) {
  breadcrumbRef.value?.enter({ id: item.id!, name: item.name })
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
  uni.$on('crm:productCategory:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('crm:productCategory:reload', handleRefresh)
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

    <!-- 搜索框 -->
    <view @click="searchVisible = true">
      <wd-search placeholder="搜索产品分类" hide-cancel disabled />
    </view>

    <!-- 搜索弹窗 -->
    <wd-popup v-model="searchVisible" position="top" :custom-style="getTopPopupStyle()" :modal-style="getTopPopupModalStyle()" @close="searchVisible = false">
      <view class="yd-search-form-container">
        <view class="yd-search-form-item">
          <view class="yd-search-form-label">
            分类名称
          </view>
          <wd-input v-model="searchName" placeholder="请输入分类名称" clearable />
        </view>
        <view class="yd-search-form-actions">
          <wd-button class="flex-1" variant="plain" @click="handleReset">
            重置
          </wd-button>
          <wd-button class="flex-1" type="primary" @click="handleSearch">
            搜索
          </wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 面包屑导航（浏览态下钻显示） -->
    <Breadcrumb v-if="!queryName" ref="breadcrumbRef" v-model="currentParentId" />

    <!-- 产品分类列表 -->
    <view class="p-24rpx">
      <view
        v-for="item in currentList"
        :key="item.id"
        class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
      >
        <view class="p-24rpx" @click="handleDetail(item.id)">
          <view class="flex items-center justify-between gap-16rpx">
            <view class="min-w-0 flex items-center">
              <view class="mr-16rpx h-48rpx w-48rpx flex shrink-0 items-center justify-center rounded-8rpx bg-[#1890ff]">
                <wd-icon name="folder" size="20px" color="#fff" />
              </view>
              <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
            </view>
            <!-- 子分类入口（浏览态且有子级时展示） -->
            <view
              v-if="!queryName && item.children && item.children.length > 0"
              class="flex shrink-0 items-center"
              @click.stop="handleEnterChildren(item)"
            >
              <text class="text-24rpx text-[#1890ff]">子分类 ({{ item.children.length }})</text>
              <wd-icon name="arrow-right" size="12px" color="#1890ff" />
            </view>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-if="!loading && currentList.length === 0" class="py-100rpx text-center">
        <wd-empty icon="content" tip="暂无产品分类数据" />
      </view>
    </view>

    <!-- 新增按钮 -->
    <wd-fab v-if="hasAccessByCodes(['crm:product-category:create'])" position="right-bottom" type="primary" :expandable="false" @click="handleForm" />
  </view>
</template>
