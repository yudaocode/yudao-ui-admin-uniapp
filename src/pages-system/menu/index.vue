<!-- 菜单树表页 -->
<script lang="ts" setup>
import type { MenuListReqVO, MenuRespVO } from '@/api/system/menu'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { getMenuList } from '@/api/system/menu'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE, SystemMenuTypeEnum } from '@/utils/constants'
import { findChildren, handleTree } from '@/utils/tree'

import Breadcrumb from './modules/breadcrumb.vue'
import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const loading = ref(false) // 列表加载中
const list = ref<MenuRespVO[]>([]) // 菜单树
const queryParams = ref<MenuListReqVO>({}) // 查询参数
const currentParentId = ref(0) // 当前层级的父菜单编号
const currentList = computed(() => {
  if (currentParentId.value === 0) return list.value
  return findChildren(list.value, currentParentId.value)
}) // 当前层级的菜单列表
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
    const data = await getMenuList(queryParams.value)
    list.value = handleTree(data)
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery(data?: MenuListReqVO) {
  queryParams.value = { ...data }
  breadcrumbRef.value?.reset()
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增菜单 */
function handleForm() {
  const parentId = currentParentId.value
  uni.navigateTo({
    url: parentId === 0 ? '/pages-system/menu/form/index' : `/pages-system/menu/form/index?parentId=${parentId}`,
  })
}

/** 查看菜单详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-system/menu/detail/index?id=${id}`,
  })
}

/** 进入子菜单层级 */
function handleEnterChildren(item: MenuRespVO) {
  breadcrumbRef.value?.enter({ id: item.id, name: item.name })
}

/** 获取菜单类型图标 */
function getTypeIcon(type: number): string {
  switch (type) {
    case SystemMenuTypeEnum.DIR:
      return 'folder'
    case SystemMenuTypeEnum.MENU:
      return 'read'
    case SystemMenuTypeEnum.BUTTON:
      return 'tips'
    default:
      return 'folder'
  }
}

/** 获取菜单类型图标背景色 */
function getTypeIconBg(type: number): string {
  switch (type) {
    case SystemMenuTypeEnum.DIR:
      return 'bg-[#1890ff]'
    case SystemMenuTypeEnum.MENU:
      return 'bg-[#52c41a]'
    case SystemMenuTypeEnum.BUTTON:
      return 'bg-[#faad14]'
    default:
      return 'bg-[#1890ff]'
  }
}

/** 获取菜单类型描述：目录、菜单展示路由，按钮展示权限标识 */
function getTypeDesc(item: MenuRespVO): string {
  switch (item.type) {
    case SystemMenuTypeEnum.DIR:
      return `路由：${item.path}`
    case SystemMenuTypeEnum.MENU:
      return `路由：${item.path}`
    case SystemMenuTypeEnum.BUTTON:
      return `权限：${item.permission}`
    default:
      return ''
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('system:menu:reload', handleRefresh)
  handleRefresh()
})

/** 卸载 */
onUnload(() => {
  uni.$off('system:menu:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="菜单管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 面包屑导航 -->
    <Breadcrumb ref="breadcrumbRef" v-model="currentParentId" />

    <!-- 列表 -->
    <view class="p-24rpx">
      <view
        v-for="item in currentList"
        :key="item.id"
        class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
      >
        <!-- 主内容区域：点击进入详情 -->
        <view class="p-24rpx" @click="handleDetail(item.id)">
          <!-- 第一行：图标、名称、状态标签 -->
          <view class="flex items-center justify-between">
            <view class="flex items-center">
              <view class="mr-16rpx h-48rpx w-48rpx flex items-center justify-center rounded-8rpx" :class="getTypeIconBg(item.type)">
                <wd-icon :name="getTypeIcon(item.type)" size="20px" color="#fff" />
              </view>
              <view class="text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <!-- 第二行：类型描述、子菜单入口 -->
          <view class="mt-12rpx flex items-center justify-between pl-64rpx">
            <view class="text-24rpx text-[#999]">
              {{ getTypeDesc(item) }}
            </view>
            <view
              v-if="item.children && item.children.length > 0"
              class="flex items-center"
              @click.stop="handleEnterChildren(item)"
            >
              <text class="text-24rpx text-[#1890ff]">子菜单 ({{ item.children.length }})</text>
              <wd-icon name="arrow-right" size="12px" color="#1890ff" />
            </view>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-if="!loading && currentList.length === 0" class="py-100rpx text-center">
        <wd-empty icon="content" tip="暂无菜单数据" />
      </view>
    </view>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['system:menu:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
