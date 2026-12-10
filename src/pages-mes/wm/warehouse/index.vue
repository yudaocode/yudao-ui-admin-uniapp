<!-- 仓库列表页 -->
<script lang="ts" setup>
import type { MesWmWarehousePageReqVO, MesWmWarehouseRespVO } from '@/api/mes/wm/warehouse'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getWarehousePage } from '@/api/mes/wm/warehouse'
import { getSimpleUserList } from '@/api/system/user'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

/** 仓库列表行（chargeUserName 为前端按用户列表回填） */
type WarehouseRow = MesWmWarehouseRespVO & { chargeUserName?: string | null }

const { hasAccessByCodes } = useAccess()
const list = ref<WarehouseRow[]>([])
const pagingRef = ref<ZPagingRef<WarehouseRow>>()
const queryParams = ref<MesWmWarehousePageReqVO>({})
let userMapPromise: Promise<Map<number, string>> | undefined // 用户名称映射缓存

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-statistics/mes/home/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const [data, userMap] = await Promise.all([
      getWarehousePage({ ...queryParams.value, pageNo, pageSize }),
      getUserMap(),
    ])
    const rows = data.list.map(item => ({ ...item, chargeUserName: item.chargeUserId == null ? null : userMap.get(item.chargeUserId) || null }))
    pagingRef.value?.completeByTotal(rows, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 获取用户名称映射 */
async function getUserMap() {
  userMapPromise ||= getSimpleUserList().then(users =>
    new Map(users.filter(user => user.id !== undefined).map(user => [user.id!, user.nickname])))
  return userMapPromise.catch((error) => {
    userMapPromise = undefined
    throw error
  })
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data?: MesWmWarehousePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增仓库 */
function handleForm() {
  uni.navigateTo({ url: `/pages-mes/wm/warehouse/form/index` })
}

/** 查看仓库详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mes/wm/warehouse/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mes:wm:warehouse:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mes:wm:warehouse:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="仓库" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 列表 -->
    <z-paging ref="pagingRef" v-model="list" :fixed="false" class="min-h-0 flex-1" :default-page-size="10" :refresher-enabled="true" :inside-more="true" :loading-more-default-as-loading="true" empty-view-text="暂无仓库数据" @query="queryList">
      <view class="p-24rpx">
        <view v-for="item in list" :key="item.id" class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm" @click="handleDetail(item.id)">
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                {{ item.name || '-' }}
              </view>
              <view v-if="item.frozen" class="text-24rpx text-[#f56c6c]">
                已冻结
              </view>
            </view>
            <view class="text-26rpx text-[#666] space-y-8rpx">
              <view>编码：{{ item.code || '-' }}</view>
              <view>面积：{{ item.area ?? '-' }} ㎡</view>
              <view>负责人：{{ item.chargeUserName || '-' }}</view>
              <view class="flex items-center">
                <text class="mr-8rpx">是否冻结：</text>
                <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="String(item.frozen)" />
              </view>
              <view v-if="item.address">
                地址：{{ item.address }}
              </view>
              <view v-if="item.remark">
                备注：{{ item.remark }}
              </view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab v-if="hasAccessByCodes(['mes:wm-warehouse:create'])" position="right-bottom" type="primary" :expandable="false" @click="handleForm" />
  </view>
</template>
