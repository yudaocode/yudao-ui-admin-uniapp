<!-- 分销用户列表页 -->
<script lang="ts" setup>
import type { BrokerageUserPageReqVO, BrokerageUserRespVO } from '@/api/mall/trade/brokerage/user'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { parseId } from '@/utils/id'
import { getBrokerageUserPage, updateBrokerageEnabled } from '@/api/mall/trade/brokerage/user'
import { useAccess } from '@/hooks/useAccess'
import { formatDisplayMoney } from '@/utils/number'
import { navigateBackPlus } from '@/utils'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const list = ref<BrokerageUserRespVO[]>([])
const pagingRef = ref<ZPagingRef<BrokerageUserRespVO>>()
const queryParams = ref<BrokerageUserPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getBrokerageUserPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: BrokerageUserPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增分销用户 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mall/trade/brokerage/user/form/index' })
}

/** 切换推广资格 */
async function handleEnabledChange(item: BrokerageUserRespVO) {
  const enabled = !item.brokerageEnabled
  try {
    await dialog.confirm({ title: '提示', msg: `确定要${enabled ? '开通' : '取消'}「${item.nickname || `用户 #${item.id}`}」的推广资格吗？` })
  } catch {
    return
  }
  try {
    await updateBrokerageEnabled({ id: parseId(item.id) as number, enabled })
    item.brokerageEnabled = enabled
    toast.success('修改成功')
  } catch {}
}

/** 查看分销用户详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/trade/brokerage/user/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mall:brokerage-user:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:brokerage-user:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="分销用户"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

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
      empty-view-text="暂无分销用户"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="mb-16rpx flex items-center gap-20rpx">
            <view v-if="item.avatar" class="shrink-0">
              <wd-img :src="item.avatar" width="88rpx" height="88rpx" mode="aspectFill" round />
            </view>
            <view class="min-w-0 flex-1">
              <view class="flex items-center justify-between gap-16rpx">
                <text class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                  {{ item.nickname || `用户 #${item.id}` }}
                </text>
                <!-- 推广资格开关（有权限时可直接切换） -->
                <view @click.stop>
                  <wd-switch
                    v-if="hasAccessByCodes(['trade:brokerage-user:update-brokerage-enable'])"
                    :model-value="!!item.brokerageEnabled"
                    @change="handleEnabledChange(item)"
                  />
                  <wd-tag v-else :type="item.brokerageEnabled ? 'success' : 'info'" plain>
                    {{ item.brokerageEnabled ? '有资格' : '无资格' }}
                  </wd-tag>
                </view>
              </view>
              <view class="mt-6rpx text-26rpx text-[#999]">
                推广员：{{ item.bindUserId ?? '无' }}
              </view>
            </view>
          </view>
          <view class="mb-12rpx flex items-center justify-between text-26rpx text-[#666]">
            <text>推广人数：{{ item.brokerageUserCount ?? 0 }}</text>
            <text>推广订单：{{ item.brokerageOrderCount ?? 0 }}</text>
            <text>已提现：{{ formatDisplayMoney(item.withdrawPrice) }}</text>
          </view>
          <view class="flex items-center justify-between text-26rpx text-[#666]">
            <text>可用佣金：{{ formatDisplayMoney(item.price) }}</text>
            <text>冻结佣金：{{ formatDisplayMoney(item.frozenPrice) }}</text>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['trade:brokerage-user:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
