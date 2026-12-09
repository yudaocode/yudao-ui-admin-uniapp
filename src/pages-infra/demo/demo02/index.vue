<!-- 示例分类树表页 -->
<script lang="ts" setup>
import type { Demo02CategoryRespVO } from '@/api/infra/demo/demo02'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { getDemo02CategoryList } from '@/api/infra/demo/demo02'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { findChildren, handleTree } from '@/utils/tree'

import Breadcrumb from './modules/breadcrumb.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const loading = ref(false) // 列表加载中
const searchName = ref('') // 名称搜索
const list = ref<Demo02CategoryRespVO[]>([]) // 分类树
const currentParentId = ref(0) // 当前层级的父分类编号
const currentList = computed(() => {
  if (currentParentId.value === 0) return list.value
  return findChildren(list.value, currentParentId.value)
})
const breadcrumbRef = ref<InstanceType<typeof Breadcrumb>>()

/** 返回上一层级或上一页 */
function handleBack() {
  if (!breadcrumbRef.value?.back()) {
    navigateBackPlus()
  }
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDemo02CategoryList({ name: searchName.value || undefined })
    list.value = handleTree(data)
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  breadcrumbRef.value?.reset()
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  searchName.value = ''
  handleQuery()
}

/** 新增示例分类 */
function handleForm() {
  const parentId = currentParentId.value
  uni.navigateTo({
    url: parentId === 0 ? '/pages-infra/demo/demo02/form/index' : `/pages-infra/demo/demo02/form/index?parentId=${parentId}`,
  })
}

/** 查看示例分类详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-infra/demo/demo02/detail/index?id=${id}`,
  })
}

/** 进入子分类层级 */
function handleEnterChildren(item: Demo02CategoryRespVO) {
  breadcrumbRef.value?.enter({ id: item.id, name: item.name })
}

/** 初始化 */
onMounted(() => {
  uni.$on('infra:demo02-category:reload', handleRefresh)
  handleRefresh()
})

/** 卸载 */
onUnload(() => {
  uni.$off('infra:demo02-category:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="示例分类"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <wd-search
      v-model="searchName"
      placeholder="搜索分类名称"
      hide-cancel
      @search="handleQuery"
      @clear="handleReset"
    />

    <!-- 面包屑导航 -->
    <Breadcrumb ref="breadcrumbRef" v-model="currentParentId" />

    <!-- 列表 -->
    <view class="p-24rpx">
      <view
        v-for="item in currentList"
        :key="item.id"
        class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
      >
        <view class="flex items-center p-24rpx" @click="handleDetail(item.id)">
          <view class="mr-16rpx h-48rpx w-48rpx flex flex-shrink-0 items-center justify-center rounded-8rpx bg-[#1890ff]">
            <wd-icon name="folder" size="20px" color="#fff" />
          </view>
          <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
            {{ item.name }}
          </view>
          <view
            v-if="item.children && item.children.length > 0"
            class="ml-16rpx flex flex-shrink-0 items-center"
            @click.stop="handleEnterChildren(item)"
          >
            <text class="text-24rpx text-[#1890ff]">子分类 ({{ item.children.length }})</text>
            <wd-icon name="arrow-right" size="12px" color="#1890ff" />
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-if="!loading && currentList.length === 0" class="py-100rpx text-center">
        <wd-empty icon="content" tip="暂无示例分类数据" />
      </view>
    </view>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['infra:demo02-category:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
