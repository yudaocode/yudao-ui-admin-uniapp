<script lang="ts" setup>
import type { ErpPurchaseOrderRespVO } from '@/api/erp/purchase/order'

import { reactive, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getPurchaseOrder, getPurchaseOrderPage } from '@/api/erp/purchase/order'
import ProductFormPicker from '@/pages-erp/product/product/components/product-form-picker.vue'
import { formatCount } from '@/utils/number'
import { formatDateRange, formatDateTime } from '@/utils/date'

const emit = defineEmits<{
  success: [order: ErpPurchaseOrderRespVO]
}>()

const toast = useToast()
const visible = ref(false)
const list = ref<ErpPurchaseOrderRespVO[]>([])
const currentOrder = ref<ErpPurchaseOrderRespVO>()
const pagingRef = ref<ZPagingRef<ErpPurchaseOrderRespVO>>()
const queryParams = reactive({
  no: undefined as string | undefined,
  productId: undefined as number | undefined,
  orderTime: [undefined, undefined] as [number | undefined, number | undefined],
})

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getPurchaseOrderPage({
      pageNo,
      pageSize,
      no: queryParams.no || undefined,
      productId: queryParams.productId,
      orderTime: formatDateRange(queryParams.orderTime),
      returnEnable: true,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 打开选择弹窗 */
function open() {
  visible.value = true
  handleReset()
}

/** 刷新列表 */
function handleRefresh() {
  currentOrder.value = undefined
  pagingRef.value?.reload()
}

/** 选择采购订单 */
function handleSelect(item: ErpPurchaseOrderRespVO) {
  currentOrder.value = item
}

/** 搜索列表 */
function handleQuery() {
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryParams.no = undefined
  queryParams.productId = undefined
  queryParams.orderTime = [undefined, undefined]
  handleRefresh()
}

/** 确认选择 */
async function handleConfirm() {
  if (!currentOrder.value?.id) {
    toast.warning('请选择采购订单')
    return
  }
  const detail = await getPurchaseOrder(currentOrder.value.id)
  if (!detail) {
    handleRefresh()
    return
  }
  emit('success', detail)
  visible.value = false
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <wd-popup
    v-model="visible"
    position="bottom"
    safe-area-inset-bottom
    custom-style="height: 86vh; border-radius: 24rpx 24rpx 0 0;"
  >
    <view class="h-full flex flex-col bg-[#f5f5f5]">
      <!-- 顶部操作 -->
      <view class="flex items-center justify-between bg-white px-24rpx py-20rpx">
        <wd-button variant="plain" size="small" @click="visible = false">
          取消
        </wd-button>
        <view class="text-32rpx text-[#333] font-semibold">
          选择可退货订单
        </view>
        <wd-button size="small" type="primary" :disabled="!currentOrder" @click="handleConfirm">
          确定
        </wd-button>
      </view>

      <!-- 搜索 -->
      <view class="bg-white px-24rpx pb-20rpx">
        <wd-input v-model="queryParams.no" placeholder="请输入订单单号" clearable />
        <ProductFormPicker v-model="queryParams.productId" label="" placeholder="请选择产品" class="mt-12rpx" />
        <yd-search-date-range v-model="queryParams.orderTime" class="mt-12rpx" label="订单时间" />
        <view class="mt-16rpx flex gap-16rpx">
          <wd-button class="flex-1" variant="plain" @click="handleReset">
            重置
          </wd-button>
          <wd-button class="flex-1" type="primary" @click="handleQuery">
            搜索
          </wd-button>
        </view>
      </view>

      <!-- 采购订单列表 -->
      <z-paging
        ref="pagingRef"
        v-model="list"
        :fixed="false"
        class="min-h-0 flex-1"
        :default-page-size="10"
        :refresher-enabled="true"
        :inside-more="true"
        :loading-more-default-as-loading="true"
        empty-view-text="暂无可退货订单"
        @query="queryList"
      >
        <view class="p-24rpx">
          <view
            v-for="item in list"
            :key="item.id"
            class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
            :class="currentOrder?.id === item.id ? 'ring-2 ring-[#1677ff]' : ''"
            @click="handleSelect(item)"
          >
            <view class="mb-12rpx flex items-center justify-between gap-16rpx">
              <view class="min-w-0 flex-1 truncate text-30rpx text-[#333] font-semibold">
                {{ item.no }}
              </view>
              <wd-icon v-if="currentOrder?.id === item.id" name="check" size="18px" color="#1677ff" />
            </view>
            <view class="mb-8rpx text-26rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">供应商：</text>{{ item.supplierName }}
            </view>
            <view v-if="item.productNames" class="mb-8rpx text-26rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">产品：</text>
              <text class="line-clamp-1">{{ item.productNames }}</text>
            </view>
            <view class="mb-8rpx text-26rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">订单时间：</text>{{ formatDateTime(item.orderTime) }}
            </view>
            <view class="flex text-26rpx text-[#666]">
              <view class="flex-1">
                <text class="mr-8rpx text-[#999]">已入库：</text>{{ formatCount(item.inCount) }}
              </view>
              <view class="flex-1">
                <text class="mr-8rpx text-[#999]">已退货：</text>{{ formatCount(item.returnCount) }}
              </view>
            </view>
          </view>
        </view>
      </z-paging>
    </view>
  </wd-popup>
</template>
