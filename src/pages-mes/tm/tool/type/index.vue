<!-- 工具类型列表页 -->
<script lang="ts" setup>
import type { MesTmToolTypePageReqVO, MesTmToolTypeRespVO } from '@/api/mes/tm/tool/type'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getToolTypePage } from '@/api/mes/tm/tool/type'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesMaintenTypeEnum } from '@/utils/constants'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<MesTmToolTypeRespVO[]>([])
const pagingRef = ref<ZPagingRef<MesTmToolTypeRespVO>>()
const queryParams = ref<MesTmToolTypePageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-statistics/mes/home/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getToolTypePage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: MesTmToolTypePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 保养周期展示 */
function formatMaintenPeriod(item: MesTmToolTypeRespVO) {
  if (!item.codeFlag || item.maintenPeriod == null) {
    return '-'
  }
  if (item.maintenType === MesMaintenTypeEnum.REGULAR) {
    return `${item.maintenPeriod} 天`
  }
  if (item.maintenType === MesMaintenTypeEnum.USAGE) {
    return `${item.maintenPeriod} 次`
  }
  return '-'
}

/** 新增工具类型 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mes/tm/tool/type/form/index' })
}

/** 查看工具类型详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mes/tm/tool/type/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mes:tm:tool-type:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mes:tm:tool-type:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="工具类型" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 列表 -->
    <z-paging ref="pagingRef" v-model="list" :fixed="false" class="min-h-0 flex-1" :default-page-size="10" :refresher-enabled="true" :inside-more="true" :loading-more-default-as-loading="true" empty-view-text="暂无工具类型数据" @query="queryList">
      <view class="p-24rpx">
        <view v-for="item in list" :key="item.id" class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm" @click="handleDetail(item.id)">
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                {{ item.name || '-' }}
              </view>
              <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="item.codeFlag" />
            </view>
            <view class="text-26rpx text-[#666] space-y-8rpx">
              <view>编码：{{ item.code || '-' }}</view>
              <view>保养维护：<dict-tag v-if="item.codeFlag && item.maintenType != null" :type="DICT_TYPE.MES_TM_MAINTEN_TYPE" :value="item.maintenType" /><text v-else>-</text></view>
              <view>保养周期：{{ formatMaintenPeriod(item) }}</view>
              <view v-if="item.remark">
                备注：{{ item.remark }}
              </view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab v-if="hasAccessByCodes(['mes:tm-tool-type:create'])" position="right-bottom" type="primary" :expandable="false" @click="handleForm" />
  </view>
</template>
