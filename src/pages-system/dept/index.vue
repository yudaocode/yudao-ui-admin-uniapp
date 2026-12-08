<!-- 部门树表页 -->
<script lang="ts" setup>
import type { DeptListReqVO, DeptRespVO } from '@/api/system/dept'
import type { UserSimpleRespVO } from '@/api/system/user'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { getDeptList } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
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
const list = ref<DeptRespVO[]>([]) // 部门树
const queryParams = ref<DeptListReqVO>({}) // 查询参数
const userList = ref<UserSimpleRespVO[]>([]) // 负责人名称映射
const currentParentId = ref(0) // 当前层级的父部门编号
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
    const data = await getDeptList(queryParams.value)
    list.value = handleTree(data)
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery(data?: DeptListReqVO) {
  queryParams.value = { ...data }
  breadcrumbRef.value?.reset()
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增部门 */
function handleForm() {
  const parentId = currentParentId.value
  uni.navigateTo({
    url: parentId === 0 ? '/pages-system/dept/form/index' : `/pages-system/dept/form/index?parentId=${parentId}`,
  })
}

/** 查看部门详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-system/dept/detail/index?id=${id}`,
  })
}

/** 进入子部门层级 */
function handleEnterChildren(item: DeptRespVO) {
  breadcrumbRef.value?.enter({ id: item.id, name: item.name })
}

/** 获取负责人名称 */
function getLeaderName(leaderUserId?: number) {
  return userList.value.find(user => user.id === leaderUserId)?.nickname
}

/** 初始化 */
onMounted(async () => {
  uni.$on('system:dept:reload', handleRefresh)
  // 加载负责人列表
  userList.value = await getSimpleUserList()
  await handleRefresh()
})

/** 卸载 */
onUnload(() => {
  uni.$off('system:dept:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="部门管理"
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
          <!-- 第一行：名称、状态标签 -->
          <view class="flex items-center justify-between">
            <view class="flex items-center">
              <view class="mr-16rpx h-48rpx w-48rpx flex items-center justify-center rounded-8rpx bg-[#1890ff]">
                <wd-icon name="folder" size="20px" color="#fff" />
              </view>
              <view class="text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <!-- 第二行：负责人、子部门入口 -->
          <view class="mt-12rpx flex items-center justify-between pl-64rpx">
            <view class="text-24rpx text-[#999]">
              负责人：{{ getLeaderName(item.leaderUserId) }}
            </view>
            <view
              v-if="item.children && item.children.length > 0"
              class="flex items-center"
              @click.stop="handleEnterChildren(item)"
            >
              <text class="text-24rpx text-[#1890ff]">子部门 ({{ item.children.length }})</text>
              <wd-icon name="arrow-right" size="12px" color="#1890ff" />
            </view>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-if="!loading && currentList.length === 0" class="py-100rpx text-center">
        <wd-empty icon="content" tip="暂无部门数据" />
      </view>
    </view>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['system:dept:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
