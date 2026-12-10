<!-- 商品列表页 -->
<script lang="ts" setup>
import type { ProductSpuPageReqVO, ProductSpuRespVO } from '@/api/mall/product/spu'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { parseId } from '@/utils/id'
import { getSpuCount, getSpuPage } from '@/api/mall/product/spu'
import { useAccess } from '@/hooks/useAccess'
import { formatDisplayMoney } from '@/utils/format'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

import SearchForm from './modules/search-form.vue'

const props = defineProps<{ categoryId?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const SPU_TABS = [
  { label: '出售中', value: 0 },
  { label: '仓库中', value: 1 },
  { label: '已售罄', value: 2 },
  { label: '警戒库存', value: 3 },
  { label: '回收站', value: 4 },
] // 商品状态 tab（value 即后端 tabType；count 由 get-count 返回）

const { hasAccessByCodes } = useAccess()
const list = ref<ProductSpuRespVO[]>([])
const pagingRef = ref<ZPagingRef<ProductSpuRespVO>>()
const tabIndex = ref(0)
const tabCounts = ref<Record<number, number>>({}) // 各 tab 商品数量（key 为 tabType）
const queryParams = ref<ProductSpuPageReqVO>({}) // 查询参数（搜索表单部分：name）
const categoryId = ref<number | undefined>(props.categoryId ? parseId(props.categoryId) : undefined) // 分类筛选（路由深链 + 搜索表单共用）
const tabType = computed(() => SPU_TABS[tabIndex.value].value)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getSpuPage({
      ...queryParams.value,
      tabType: tabType.value,
      categoryId: categoryId.value,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 加载各 tab 数量（带上当前筛选条件，与列表口径一致） */
async function loadTabCounts() {
  const res = await getSpuCount({ ...queryParams.value, categoryId: categoryId.value })
  const counts: Record<number, number> = {}
  Object.keys(res || {}).forEach((key) => {
    counts[Number(key)] = Number(res[key]) || 0
  })
  tabCounts.value = counts
}

/** 刷新列表和各 tab 数量 */
function handleRefresh() {
  loadTabCounts()
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data: ProductSpuPageReqVO = {}) {
  // categoryId 单独维护（与路由深链共用），其余进 queryParams
  const { categoryId: cid, ...rest } = data
  categoryId.value = cid
  queryParams.value = { ...rest }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** tab 切换 */
function handleTabChange({ index }: { index: number }) {
  tabIndex.value = index
  handleRefresh()
}

/** 新增商品 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mall/product/spu/form/index' })
}

/** 查看商品详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/product/spu/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  loadTabCounts()
  uni.$on('mall:product-spu:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:product-spu:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="商品管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm :initial-category-id="categoryId" @search="handleQuery" @reset="handleReset" />

    <!-- 商品状态 tab -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" slidable="always" @change="handleTabChange">
        <wd-tab
          v-for="tab in SPU_TABS"
          :key="tab.value"
          :title="`${tab.label}(${tabCounts[tab.value] ?? 0})`"
        />
      </wd-tabs>
    </view>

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
      empty-view-text="暂无商品数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="flex items-start gap-20rpx">
            <view v-if="item.picUrl" class="shrink-0">
              <wd-img :src="item.picUrl" width="140rpx" height="140rpx" radius="8rpx" mode="aspectFill" />
            </view>
            <view class="min-w-0 flex-1">
              <view class="mb-12rpx flex items-start justify-between gap-16rpx">
                <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                  {{ item.name || '-' }}
                </view>
                <dict-tag v-if="item.status != null" :type="DICT_TYPE.PRODUCT_SPU_STATUS" :value="item.status" />
              </view>
              <view class="mb-12rpx text-34rpx text-[#fa8c16] font-semibold">
                {{ formatDisplayMoney(item.price) }}
              </view>
              <view class="flex items-center gap-24rpx text-26rpx text-[#666]">
                <text>库存：{{ item.stock ?? '-' }}</text>
                <text>销量：{{ item.salesCount ?? '-' }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['product:spu:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
