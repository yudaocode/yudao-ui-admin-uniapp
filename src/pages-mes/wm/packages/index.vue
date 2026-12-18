<!-- 装箱单列表页 -->
<script lang="ts" setup>
import type { MesWmPackagePageReqVO, MesWmPackageRespVO } from '@/api/mes/wm/packages'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { addChildPackage, getPackagePage } from '@/api/mes/wm/packages'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesWmPackageStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import PackagePicker from './components/package-picker.vue'
import Breadcrumb from './modules/breadcrumb.vue'
import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const list = ref<MesWmPackageRespVO[]>([])
const pagingRef = ref<ZPagingRef<MesWmPackageRespVO>>()
const queryParams = ref<MesWmPackagePageReqVO>({})
const currentParentId = ref(0) // 0 表示全部装箱单，其它值只看该父箱的子箱
const parentMap = ref(new Map<number, MesWmPackageRespVO>()) // 已进入的父箱，按编号缓存
const breadcrumbRef = ref<InstanceType<typeof Breadcrumb>>()
const packagePickerRef = ref<InstanceType<typeof PackagePicker>>()
const canCreate = computed(() => currentParentId.value === 0 && hasAccessByCodes(['mes:wm-package:create']))
const canAddChild = computed(() => parentMap.value.get(currentParentId.value)?.status === MesWmPackageStatusEnum.PREPARE && hasAccessByCodes(['mes:wm-package:update'])) // 只有草稿父箱能添加子箱

/** 返回上一页或上一层级 */
function handleBack() {
  if (!breadcrumbRef.value?.back()) {
    navigateBackPlus('/pages-statistics/mes/home/index')
  }
}

/** 进入子箱层级 */
function handleEnterChildren(item: MesWmPackageRespVO) {
  parentMap.value.set(item.id, item)
  breadcrumbRef.value?.enter({ id: item.id, name: item.code })
}

/** 客户展示 */
function getClientText(item: MesWmPackageRespVO) {
  const code = item.clientCode || ''
  const name = item.clientName || ''
  return [code, name].filter(Boolean).join(' / ')
}

/** 尺寸展示 */
function getSizeText(item: MesWmPackageRespVO) {
  const sizes = [item.length, item.width, item.height]
  if (sizes.every(value => value == null)) {
    return ''
  }
  const values = sizes.map(value => value ?? '').join(' x ')
  return `${values} ${item.sizeUnitName || ''}`.trim()
}

/** 重量展示 */
function getWeightText(item: MesWmPackageRespVO) {
  if (item.netWeight == null && item.grossWeight == null) {
    return ''
  }
  const net = item.netWeight ?? ''
  const gross = item.grossWeight ?? ''
  return `净重 ${net} / 毛重 ${gross} ${item.weightUnitName || ''}`.trim()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const params = {
      ...queryParams.value,
      parentId: currentParentId.value === 0 ? undefined : currentParentId.value,
      pageNo,
      pageSize,
    }
    const data = await getPackagePage(params)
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
function handleQuery(data?: MesWmPackagePageReqVO) {
  queryParams.value = { ...data }
  // 在子箱层级时回到全部装箱单，由层级监听刷新
  if (currentParentId.value !== 0) {
    breadcrumbRef.value?.reset()
    return
  }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增装箱单 */
function handleForm() {
  uni.navigateTo({
    url: '/pages-mes/wm/packages/form/index',
  })
}

/** 打开子箱选择器 */
function openPackagePicker() {
  packagePickerRef.value?.open()
}

/** 添加子箱 */
async function handlePackageConfirm(item: MesWmPackageRespVO) {
  await addChildPackage(currentParentId.value, item.id)
  toast.success('添加成功')
  handleRefresh()
}

/** 查看装箱单详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-mes/wm/packages/detail/index?id=${id}`,
  })
}

/** 切换层级后重新加载 */
watch(currentParentId, handleRefresh)

/** 初始化 */
onMounted(() => {
  uni.$on('mes:wm:packages:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mes:wm:packages:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="MES 装箱单管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 面包屑导航 -->
    <Breadcrumb ref="breadcrumbRef" v-model="currentParentId" />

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
      :empty-view-text="currentParentId === 0 ? '暂无装箱单数据' : '暂无子箱'"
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
            <view class="mb-16rpx flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1">
                <view class="truncate text-32rpx text-[#333] font-semibold">
                  {{ item.code }}
                </view>
                <view class="mt-4rpx truncate text-24rpx text-[#999]">
                  {{ item.parentId && item.parentId !== 0 ? `子箱 #${item.parentId}` : '主箱' }}
                </view>
              </view>
              <dict-tag v-if="item.status != null" :type="DICT_TYPE.MES_WM_PACKAGE_STATUS" :value="item.status" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">装箱日期：</text>
              <text class="min-w-0 flex-1 truncate">{{ formatDateTime(item.packageDate) }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">销售订单：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.salesOrderCode }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">发票编号：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.invoiceCode }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">客户：</text>
              <text class="min-w-0 flex-1 truncate">{{ getClientText(item) }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">尺寸：</text>
              <text class="min-w-0 flex-1 truncate">{{ getSizeText(item) }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">重量：</text>
              <text class="min-w-0 flex-1 truncate">{{ getWeightText(item) }}</text>
            </view>
            <view class="flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">检查员：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.inspectorName }}</text>
            </view>
          </view>
          <view
            class="flex items-center justify-end border-t border-[#f0f0f0] px-24rpx py-16rpx"
            @click.stop="handleEnterChildren(item)"
          >
            <text class="text-26rpx text-[#1890ff]">子箱</text>
            <wd-icon name="arrow-right" size="12px" color="#1890ff" />
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="canCreate"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
    <!-- 添加子箱按钮 -->
    <wd-fab
      v-else-if="canAddChild"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="openPackagePicker"
    />

    <!-- 子箱选择弹窗 -->
    <PackagePicker
      ref="packagePickerRef"
      title="选择子箱"
      empty-tip="暂无可作为子箱的已完成装箱单"
      :exclude-id="currentParentId || undefined"
      childable-only
      @confirm="handlePackageConfirm"
    />
  </view>
</template>
