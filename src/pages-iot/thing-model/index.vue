<!-- 物模型列表页 -->
<script lang="ts" setup>
import type { IotThingModelPageReqVO, IotThingModelRespVO } from '@/api/iot/thing-model'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { getThingModelPage, getThingModelTSLByProductId } from '@/api/iot/thing-model'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE, getDataTypeOptionsLabel } from '@/utils/constants'
import { formatJson } from '@/utils/format'
import { parseId } from '@/utils/id'

import SearchForm from './modules/search-form.vue'

const props = defineProps<{ productId?: number | any }>()
definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<IotThingModelRespVO[]>([])
const pagingRef = ref<ZPagingRef<IotThingModelRespVO>>()
const defaultProductId = props.productId ? parseId(props.productId) : undefined // 入口预置的产品编号
const queryParams = ref<IotThingModelPageReqVO>({ productId: defaultProductId })
const canCreate = computed(() => (parseId(queryParams.value.productId) as number) > 0) // 选定产品后才允许新增
const showTsl = computed(() => (parseId(queryParams.value.productId) as number) > 0 && hasAccessByCodes(['iot:thing-model:query']))
const tslVisible = ref(false)
const tslJson = ref('')

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  // 未选择产品时不发请求，产品编号为必填条件
  if (!queryParams.value.productId) {
    pagingRef.value?.completeByTotal([], 0)
    return
  }
  try {
    const data = await getThingModelPage({ ...queryParams.value, productId: queryParams.value.productId, pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索列表 */
function handleQuery(data?: IotThingModelPageReqVO) {
  queryParams.value = {
    ...data,
    productId: data?.productId ?? defaultProductId,
  }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 新增物模型 */
function handleForm() {
  uni.navigateTo({ url: `/pages-iot/thing-model/form/index${queryParams.value.productId ? `?productId=${queryParams.value.productId}` : ''}` })
}

/** 查看物模型详情 */
function handleDetail(id?: number) {
  uni.navigateTo({ url: `/pages-iot/thing-model/detail/index?id=${id}` })
}

/** 获取数据类型展示 */
function getThingModelDataTypeLabel(item: IotThingModelRespVO) {
  return getDataTypeOptionsLabel(item.property?.dataType)
}

/** 查看物模型 TSL */
async function handleTsl() {
  const productId = parseId(queryParams.value.productId) as number
  if (!(productId > 0)) {
    return
  }
  const tsl = await getThingModelTSLByProductId(productId)
  tslJson.value = formatJson(tsl, '{}')
  tslVisible.value = true
}

/** 初始化 */
onMounted(() => {
  uni.$on('iot:thingmodel:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('iot:thingmodel:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="产品物模型" placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-24rpx pl-4rpx">
          <wd-icon name="arrow-left" size="38rpx" color="#333" @click="handleBack" />
          <text v-if="showTsl" class="text-28rpx text-[#333]" @click="handleTsl">TSL</text>
        </view>
      </template>
    </wd-navbar>

    <!-- 搜索 -->
    <SearchForm :default-product-id="defaultProductId" @search="handleQuery" @reset="handleReset" />

    <!-- 物模型列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无物模型数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view v-for="item in list" :key="item.id" class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm" @click="handleDetail(item.id)">
          <view class="mb-16rpx flex items-center justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.name }}
            </view>
            <view class="shrink-0">
              <dict-tag :type="DICT_TYPE.IOT_THING_MODEL_TYPE" :value="item.type" />
            </view>
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">标识符：</text>{{ item.identifier }}
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">数据类型：</text>{{ getThingModelDataTypeLabel(item) }}
          </view>
          <view class="text-24rpx text-[#999]">
            {{ item.description || '暂无描述' }}
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="canCreate && hasAccessByCodes(['iot:thing-model:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />

    <!-- 物模型 TSL 弹窗 -->
    <wd-popup v-model="tslVisible" position="bottom" custom-style="border-radius: 24rpx 24rpx 0 0;">
      <view class="max-h-[80vh] p-24rpx">
        <view class="mb-24rpx text-center text-32rpx text-[#333] font-semibold">
          物模型 TSL
        </view>
        <scroll-view scroll-y class="max-h-[60vh]">
          <text class="break-all text-24rpx text-[#666]">{{ tslJson }}</text>
        </scroll-view>
        <wd-button class="mt-24rpx" block @click="tslVisible = false">
          关闭
        </wd-button>
      </view>
    </wd-popup>
  </view>
</template>
