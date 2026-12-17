<!-- 设备类型树表页 -->
<script lang="ts" setup>
import type { MesDvMachineryTypeListReqVO, MesDvMachineryTypeRespVO } from '@/api/mes/dv/machinery/type'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { getMachineryTypeList } from '@/api/mes/dv/machinery/type'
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

/** 设备类型树节点（children 由 handleTree 前端组装） */
type MachineryTypeTreeNode = MesDvMachineryTypeRespVO & { children?: MachineryTypeTreeNode[] }

const { hasAccessByCodes } = useAccess()
const loading = ref(false)
const list = ref<MachineryTypeTreeNode[]>([])
const currentParentId = ref(0)
const breadcrumbRef = ref<InstanceType<typeof Breadcrumb>>()
const queryParams = ref<MesDvMachineryTypeListReqVO>({})
const currentList = computed(() => {
  if (currentParentId.value === 0) {
    return list.value.filter(item => (item.parentId ?? 0) === 0)
  }
  return findChildren(list.value, currentParentId.value)
}) // 当前层级展示的类型列表

/** 返回上一页或上一层级 */
function handleBack() {
  if (!breadcrumbRef.value?.back()) {
    navigateBackPlus('/pages-statistics/mes/home/index')
  }
}

/** 进入子类型 */
function handleEnterChildren(item: MesDvMachineryTypeRespVO) {
  breadcrumbRef.value?.enter({ id: item.id!, name: item.name })
}

/** 查询设备类型列表 */
async function getList() {
  loading.value = true
  try {
    const data = await getMachineryTypeList(queryParams.value)
    list.value = handleTree(data || [])
  } finally {
    loading.value = false
  }
}

/** 刷新列表 */
function handleRefresh() {
  getList()
}

/** 搜索列表 */
function handleQuery(data?: MesDvMachineryTypeListReqVO) {
  queryParams.value = { ...data }
  currentParentId.value = 0
  breadcrumbRef.value?.reset()
  getList()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增设备类型 */
function handleForm() {
  const parentId = currentParentId.value
  uni.navigateTo({
    url: parentId === 0 ? '/pages-mes/dv/machinery/type/form/index' : `/pages-mes/dv/machinery/type/form/index?parentId=${parentId}`,
  })
}

/** 查看设备类型详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mes/dv/machinery/type/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  getList()
  uni.$on('mes:dv:machinery-type:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mes:dv:machinery-type:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar title="设备类型" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 面包屑导航 -->
    <Breadcrumb ref="breadcrumbRef" v-model="currentParentId" />

    <!-- 列表 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <view class="p-24rpx">
        <view v-for="item in currentList" :key="item.id" class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
          <view class="p-24rpx" @click="handleDetail(item.id)">
            <view class="flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1">
                <view class="mb-12rpx flex items-center">
                  <view class="mr-16rpx h-48rpx w-48rpx flex shrink-0 items-center justify-center rounded-8rpx bg-[#722ed1]">
                    <wd-icon name="folder" size="20px" color="#fff" />
                  </view>
                  <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                    {{ item.name }}
                  </view>
                </view>
                <view class="text-26rpx text-[#666] space-y-8rpx">
                  <view>编码：{{ item.code }}</view>
                  <view>排序：{{ item.sort }}</view>
                  <view class="flex items-center">
                    <text class="mr-8rpx">状态：</text>
                    <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
                  </view>
                </view>
              </view>
              <view v-if="item.children && item.children.length > 0" class="mt-4rpx flex shrink-0 items-center" @click.stop="handleEnterChildren(item)">
                <text class="text-24rpx text-[#722ed1]">子类型({{ item.children.length }})</text>
                <wd-icon name="arrow-right" size="12px" color="#722ed1" />
              </view>
            </view>
          </view>
        </view>
        <view v-if="!loading && currentList.length === 0" class="py-100rpx text-center">
          <wd-empty icon="content" tip="暂无设备类型数据" />
        </view>
      </view>
    </scroll-view>

    <!-- 新增按钮 -->
    <wd-fab v-if="hasAccessByCodes(['mes:dv-machinery-type:create'])" position="right-bottom" type="primary" :expandable="false" @click="handleForm" />
  </view>
</template>
