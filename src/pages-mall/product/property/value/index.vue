<!-- 商品属性值列表页 -->
<script lang="ts" setup>
import type { ProductPropertyValuePageReqVO, ProductPropertyValueRespVO } from '@/api/mall/product/property'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { parseId } from '@/utils/id'
import { getPropertyValuePage, getSimplePropertyList } from '@/api/mall/product/property'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

const props = defineProps<{
  propertyId?: number | any // 由属性列表「属性值」入口传入，进入后仅展示该属性下的属性值
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<ProductPropertyValueRespVO[]>([])
const pagingRef = ref<ZPagingRef<ProductPropertyValueRespVO>>()
const scopedPropertyId = props.propertyId != null && props.propertyId !== '' ? parseId(props.propertyId) : undefined // 路由透传的属性编号（限定作用域），undefined 表示展示全部
const queryParams = ref<ProductPropertyValuePageReqVO>(scopedPropertyId != null ? { propertyId: scopedPropertyId } : {})
const propertyNameMap = ref<Record<number, string>>({}) // 属性编号到名称映射，用于回显所属属性名
const navbarTitle = computed(() => scopedPropertyId != null ? (propertyNameMap.value[scopedPropertyId] || '属性值') : '属性值') // 限定属性时标题显示属性名

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 获取属性名称 */
function getPropertyName(propertyId?: number) {
  if (propertyId == null) {
    return '-'
  }
  return propertyNameMap.value[propertyId] || `属性 #${propertyId}`
}

/** 加载属性名称映射 */
async function loadPropertyNames() {
  const list = await getSimplePropertyList()
  const map: Record<number, string> = {}
  list.forEach((item) => {
    if (item.id != null) {
      map[item.id] = item.name
    }
  })
  propertyNameMap.value = map
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getPropertyValuePage({ ...queryParams.value, pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表（限定属性时始终保留 propertyId 作用域） */
function handleQuery(data?: ProductPropertyValuePageReqVO) {
  queryParams.value = scopedPropertyId != null
    ? { ...data, propertyId: scopedPropertyId }
    : { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增属性值（限定属性时带上 propertyId，表单内锁定所属属性） */
function handleForm() {
  const url = scopedPropertyId != null
    ? `/pages-mall/product/property/value/form/index?propertyId=${scopedPropertyId}`
    : '/pages-mall/product/property/value/form/index'
  uni.navigateTo({ url })
}

/** 查看商品属性值详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/product/property/value/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  loadPropertyNames()
  uni.$on('mall:product-property-value:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:product-property-value:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      :title="navbarTitle"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm :property-id="scopedPropertyId" @search="handleQuery" @reset="handleReset" />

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
      empty-view-text="暂无属性值数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="mb-12rpx truncate text-32rpx text-[#333] font-semibold">
            {{ item.name || '-' }}
          </view>
          <view v-if="scopedPropertyId == null" class="mb-8rpx flex items-center text-26rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">所属属性：</text>
            <text class="truncate">{{ getPropertyName(item.propertyId) }}</text>
          </view>
          <view class="flex items-center text-26rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">创建时间：</text>
            <text>{{ formatDateTime(item.createTime) || '-' }}</text>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['product:property:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
