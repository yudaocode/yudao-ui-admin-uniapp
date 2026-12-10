<!-- 会员详情页 -->
<script lang="ts" setup>
import type { MemberUserRespVO } from '@/api/member/user'
import type { PayWalletRespVO } from '@/api/pay/wallet/balance'

import { onUnload } from '@dcloudio/uni-app'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, nextTick, onMounted, ref, watch } from 'vue'

import { getUser } from '@/api/member/user'
import { getWallet } from '@/api/pay/wallet/balance'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import CouponSendForm from '../components/coupon-send-form.vue'
import AddressList from './modules/address-list.vue'
import AfterSaleList from './modules/after-sale-list.vue'
import BalanceList from './modules/balance-list.vue'
import BalanceUpdateForm from './modules/balance-update-form.vue'
import BrokerageList from './modules/brokerage-list.vue'
import CouponList from './modules/coupon-list.vue'
import ExperienceList from './modules/experience-list.vue'
import FavoriteList from './modules/favorite-list.vue'
import LevelUpdateForm from './modules/level-update-form.vue'
import OrderList from './modules/order-list.vue'
import PointList from './modules/point-list.vue'
import PointUpdateForm from './modules/point-update-form.vue'
import SignList from './modules/sign-list.vue'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const tabs: { key: string, title: string }[] = [
  { key: 'basic', title: '基本信息' },
  { key: 'point', title: '积分' },
  { key: 'sign', title: '签到' },
  { key: 'experience', title: '成长值' },
  { key: 'balance', title: '余额' },
  { key: 'address', title: '收货地址' },
  { key: 'order', title: '订单管理' },
  { key: 'after-sale', title: '售后管理' },
  { key: 'favorite', title: '收藏记录' },
  { key: 'coupon', title: '优惠券' },
  { key: 'brokerage', title: '推广用户' },
]
const { hasAccessByCodes } = useAccess()
const toast = useToast()
const detailData = ref<MemberUserRespVO>()
const walletData = ref<PayWalletRespVO>()
const tabIndex = ref('0')
const loadedTabs = ref(new Set<string>(['basic'])) // 已加载过的分类；懒加载，避免打开详情即并发全部列表请求
const moreActionVisible = ref(false)
const levelFormVisible = ref(false)
const pointFormVisible = ref(false)
const balanceFormVisible = ref(false)
const couponSendVisible = ref(false)
const activeTab = computed(() => tabs[Number(tabIndex.value)]?.key || 'basic')
const isPagingTab = computed(() => !['basic', 'address'].includes(activeTab.value)) // 分页详情分类使用固定高布局
const moreActions = computed(() => {
  const actions = []
  if (hasAccessByCodes(['member:user:update-level'])) {
    actions.push({ name: '修改等级', value: 'update-level' })
  }
  if (hasAccessByCodes(['member:user:update-point'])) {
    actions.push({ name: '修改积分', value: 'update-point' })
  }
  if (hasAccessByCodes(['pay:wallet:update-balance'])) {
    actions.push({ name: '修改余额', value: 'update-balance' })
  }
  if (hasAccessByCodes(['promotion:coupon:send'])) {
    actions.push({ name: '发送优惠券', value: 'send-coupon' })
  }
  return actions
})
const hasMoreActions = computed(() => moreActions.value.length > 0)

/** 切换详情分类时记录已加载分类，实现懒加载 */
watch(activeTab, value => loadedTabs.value.add(value))

/** 金额分转元展示 */
function formatAmount(value?: number | string) {
  return `￥${(Number(value || 0) / 100).toFixed(2)}`
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-member/user/index')
}

/** 加载会员详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    const userId = parseId(props.id) as number
    detailData.value = await getUser(userId)
    if (hasAccessByCodes(['pay:wallet:query'])) {
      walletData.value = await getWallet({ userId })
    }
  } finally {
    toast.close()
  }
}

/** 编辑会员 */
function handleEdit() {
  uni.navigateTo({
    url: `/pages-member/user/form/index?id=${props.id}`,
  })
}

/** 打开更多操作表单 */
function openMoreActionForm(value: string) {
  if (value === 'update-level') {
    levelFormVisible.value = true
  } else if (value === 'update-point') {
    pointFormVisible.value = true
  } else if (value === 'update-balance') {
    balanceFormVisible.value = true
  } else if (value === 'send-coupon') {
    couponSendVisible.value = true
  }
}

/** 选择更多操作 */
function handleMoreAction({ item }: { item: { value: string } }) {
  moreActionVisible.value = false
  nextTick(() => {
    setTimeout(() => openMoreActionForm(item.value), 220)
  })
}

/** 操作成功 */
function handleActionSuccess() {
  uni.$emit('member:user:reload')
}

/** 初始化 */
onMounted(() => {
  uni.$on('member:user:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('member:user:reload', getDetail)
})
</script>

<template>
  <view
    class="yd-page-container"
    :class="{
      'yd-page-container-paging': isPagingTab,
      'pb-[140rpx]': !isPagingTab,
    }"
  >
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="会员详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情分类 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" slidable="always">
        <template v-for="(tab, index) in tabs" :key="tab.key">
          <wd-tab v-if="tab.key !== 'balance' || hasAccessByCodes(['pay:wallet:query'])" :name="String(index)" :title="tab.title" />
        </template>
      </wd-tabs>
    </view>

    <!-- 基本信息 -->
    <template v-if="activeTab === 'basic'">
      <!-- 会员概览 -->
      <view class="bg-white p-24rpx">
        <view class="mb-24rpx flex items-center gap-20rpx">
          <wd-img
            v-if="detailData?.avatar"
            :src="detailData.avatar"
            :width="56"
            :height="56"
            mode="aspectFill"
            round
          />
          <view
            v-else
            class="h-112rpx w-112rpx flex items-center justify-center rounded-full bg-[#1890ff] text-40rpx text-white"
          >
            {{ (detailData?.nickname || detailData?.mobile || '会').charAt(0) }}
          </view>
          <view class="min-w-0 flex-1">
            <view class="truncate text-36rpx text-[#333] font-semibold">
              {{ detailData?.nickname || detailData?.name || '-' }}
            </view>
            <view class="mt-8rpx text-26rpx text-[#999]">
              {{ detailData?.mobile || '未绑定手机号' }}
            </view>
          </view>
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
          <text v-else class="text-26rpx text-[#999]">-</text>
        </view>
        <view class="grid grid-cols-3 gap-12rpx rounded-8rpx bg-[#f7f8fa] p-16rpx text-center">
          <view>
            <view class="text-32rpx text-[#333] font-semibold">
              {{ detailData?.point ?? 0 }}
            </view>
            <view class="mt-4rpx text-22rpx text-[#999]">
              当前积分
            </view>
          </view>
          <view>
            <view class="text-32rpx text-[#333] font-semibold">
              {{ detailData?.totalPoint ?? 0 }}
            </view>
            <view class="mt-4rpx text-22rpx text-[#999]">
              总积分
            </view>
          </view>
          <view>
            <view class="text-32rpx text-[#333] font-semibold">
              {{ detailData?.experience ?? 0 }}
            </view>
            <view class="mt-4rpx text-22rpx text-[#999]">
              成长值
            </view>
          </view>
          <view v-if="hasAccessByCodes(['pay:wallet:query'])">
            <view class="break-all text-28rpx text-[#333] font-semibold">
              {{ formatAmount(walletData?.balance) }}
            </view>
            <view class="mt-4rpx text-22rpx text-[#999]">
              当前余额
            </view>
          </view>
          <view v-if="hasAccessByCodes(['pay:wallet:query'])">
            <view class="break-all text-28rpx text-[#333] font-semibold">
              {{ formatAmount(walletData?.totalExpense) }}
            </view>
            <view class="mt-4rpx text-22rpx text-[#999]">
              支出金额
            </view>
          </view>
          <view v-if="hasAccessByCodes(['pay:wallet:query'])">
            <view class="break-all text-28rpx text-[#333] font-semibold">
              {{ formatAmount(walletData?.totalRecharge) }}
            </view>
            <view class="mt-4rpx text-22rpx text-[#999]">
              充值金额
            </view>
          </view>
        </view>
      </view>

      <!-- 基础字段 -->
      <wd-cell-group border>
        <wd-cell title="真实姓名" :value="detailData?.name || '-'" />
        <wd-cell title="邮箱" :value="detailData?.email || '-'" />
        <wd-cell title="性别">
          <dict-tag v-if="detailData?.sex != null" :type="DICT_TYPE.SYSTEM_USER_SEX" :value="detailData?.sex" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="所在地" :value="detailData?.areaName || '-'" />
        <wd-cell title="会员等级" :value="detailData?.levelName || '-'" />
        <wd-cell title="用户分组" :value="detailData?.groupName || '-'" />
        <wd-cell title="注册 IP" :value="detailData?.registerIp || '-'" />
        <wd-cell title="最后登录 IP" :value="detailData?.loginIp || '-'" />
        <wd-cell title="生日" :value="formatDate(detailData?.birthday) || '-'" />
        <wd-cell title="注册时间" :value="formatDateTime(detailData?.createTime) || '-'" />
        <wd-cell title="最后登录时间" :value="formatDateTime(detailData?.loginDate) || '-'" />
        <wd-cell title="会员备注" :value="detailData?.mark || '-'" />
      </wd-cell-group>
    </template>

    <!-- 明细列表 -->
    <PointList v-if="loadedTabs.has('point')" v-show="activeTab === 'point'" class="min-h-0 flex-1" :user-id="props.id" />
    <SignList v-if="loadedTabs.has('sign')" v-show="activeTab === 'sign'" class="min-h-0 flex-1" :user-id="props.id" />
    <ExperienceList v-if="loadedTabs.has('experience')" v-show="activeTab === 'experience'" class="min-h-0 flex-1" :user-id="props.id" />
    <BalanceList v-if="loadedTabs.has('balance') && hasAccessByCodes(['pay:wallet:query'])" v-show="activeTab === 'balance'" class="min-h-0 flex-1" :wallet-id="walletData?.id" />
    <AddressList v-if="loadedTabs.has('address')" v-show="activeTab === 'address'" :user-id="props.id" />
    <OrderList v-if="loadedTabs.has('order')" v-show="activeTab === 'order'" class="min-h-0 flex-1" :user-id="props.id" />
    <AfterSaleList v-if="loadedTabs.has('after-sale')" v-show="activeTab === 'after-sale'" class="min-h-0 flex-1" :user-id="props.id" />
    <FavoriteList v-if="loadedTabs.has('favorite')" v-show="activeTab === 'favorite'" class="min-h-0 flex-1" :user-id="props.id" />
    <CouponList v-if="loadedTabs.has('coupon')" v-show="activeTab === 'coupon'" class="min-h-0 flex-1" :user-id="props.id" />
    <BrokerageList v-if="loadedTabs.has('brokerage')" v-show="activeTab === 'brokerage'" class="min-h-0 flex-1" :bind-user-id="props.id" />

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['member:user:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasMoreActions"
          class="flex-1" type="info" @click="moreActionVisible = true"
        >
          更多
        </wd-button>
      </view>
    </view>

    <!-- 更多操作菜单 -->
    <wd-action-sheet v-model="moreActionVisible" :actions="moreActions" @select="handleMoreAction" />
    <!-- 修改等级弹窗 -->
    <LevelUpdateForm v-model="levelFormVisible" :user-id="props.id" @success="handleActionSuccess" />
    <!-- 修改积分弹窗 -->
    <PointUpdateForm v-model="pointFormVisible" :user-id="props.id" @success="handleActionSuccess" />
    <!-- 修改余额弹窗 -->
    <BalanceUpdateForm v-model="balanceFormVisible" :user-id="props.id" @success="handleActionSuccess" />
    <!-- 发送优惠券弹窗 -->
    <CouponSendForm v-model="couponSendVisible" :user-id="props.id" @success="handleActionSuccess" />
  </view>
</template>
