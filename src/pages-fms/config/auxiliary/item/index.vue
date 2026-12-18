<!-- 辅助核算项目列表页 -->
<script lang="ts" setup>
import type { FmsAuxiliaryItemPageReqVO, FmsAuxiliaryItemRespVO } from '@/api/fms/config/auxiliary/item'
import type { FmsAuxiliaryTypeRespVO } from '@/api/fms/config/auxiliary/type'

import { onUnload } from '@dcloudio/uni-app'

import { getAuxiliaryItemPage } from '@/api/fms/config/auxiliary/item'
import { getAuxiliaryTypeList } from '@/api/fms/config/auxiliary/type'
import { useAccess } from '@/hooks/useAccess'
import { useFmsStore } from '@/store/fms'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE, FMS_AUXILIARY_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import SearchForm from './modules/search-form.vue'

const props = defineProps<{
  auxiliaryTypeId?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const fmsStore = useFmsStore()
const list = ref<FmsAuxiliaryItemRespVO[]>([])
const queryParams = ref<Omit<FmsAuxiliaryItemPageReqVO, 'accountSetId' | 'auxiliaryTypeId'>>({})
const pagingRef = ref<ZPagingRef<FmsAuxiliaryItemRespVO>>()
const auxiliaryType = ref<FmsAuxiliaryTypeRespVO>()

const isInventory = computed(() => auxiliaryType.value?.type === FMS_AUXILIARY_TYPE.INVENTORY)
const canCreate = computed(() => fmsStore.isAccountSetWritable && hasAccessByCodes(['fms:config:auxiliary:create'])) // 当前账套可写且有新增权限时才允许新增

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-fms/config/auxiliary/index')
}

/** 加载当前类别信息（辅助核算类别无 /get 接口，从账套级列表中查找） */
async function loadAuxiliaryType() {
  const accountSetId = fmsStore.accountSet?.id
  if (!accountSetId || !props.auxiliaryTypeId) {
    return
  }
  const typeList = await getAuxiliaryTypeList(accountSetId)
  auxiliaryType.value = typeList.find(item => item.id === parseId(props.auxiliaryTypeId))
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  const accountSetId = fmsStore.accountSet?.id
  if (!accountSetId || !props.auxiliaryTypeId) {
    pagingRef.value?.complete([])
    return
  }
  try {
    const data = await getAuxiliaryItemPage({
      accountSetId,
      auxiliaryTypeId: props.auxiliaryTypeId,
      ...queryParams.value,
      pageNo,
      pageSize,
    })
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
function handleQuery(data?: Omit<FmsAuxiliaryItemPageReqVO, 'accountSetId' | 'auxiliaryTypeId'>) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增项目 */
function handleForm() {
  uni.navigateTo({ url: `/pages-fms/config/auxiliary/item/form/index?auxiliaryTypeId=${props.auxiliaryTypeId}` })
}

/** 查看项目详情 */
function handleDetail(item: FmsAuxiliaryItemRespVO) {
  uni.navigateTo({
    url: `/pages-fms/config/auxiliary/item/detail/index?id=${item.id}&auxiliaryTypeId=${props.auxiliaryTypeId}`,
  })
}

/** 初始化 */
onMounted(async () => {
  await fmsStore.loadAccountSetList()
  await loadAuxiliaryType()
  uni.$on('fms:config:auxiliary:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('fms:config:auxiliary:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      :title="auxiliaryType?.name || '辅助核算项目'"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 项目列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无辅助核算项目"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item)"
        >
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.name }}
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">编码：</text>{{ item.code }}
          </view>
          <template v-if="isInventory">
            <view class="mb-12rpx text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">规格：</text>{{ item.specification }}
            </view>
            <view class="mb-12rpx text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">单位：</text>{{ item.unit }}
            </view>
          </template>
          <view v-if="item.remark" class="mb-12rpx truncate text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">备注：</text>{{ item.remark }}
          </view>
          <view class="text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">创建时间：</text>{{ formatDateTime(item.createTime) }}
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
  </view>
</template>
