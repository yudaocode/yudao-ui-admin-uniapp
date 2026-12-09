<!-- 支付渠道配置页 -->
<script lang="ts" setup>
import type { PayChannelRespVO } from '@/api/pay/channel'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { getChannelList } from '@/api/pay/channel'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE, PayChannelEnum } from '@/utils/constants'

const props = defineProps<{
  appId?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<PayChannelRespVO[]>([]) // 渠道列表
const channelGroups = [
  {
    title: '支付宝支付',
    channels: [
      PayChannelEnum.ALIPAY_PC,
      PayChannelEnum.ALIPAY_WAP,
      PayChannelEnum.ALIPAY_APP,
      PayChannelEnum.ALIPAY_QR,
      PayChannelEnum.ALIPAY_BAR,
    ],
  },
  {
    title: '微信支付',
    channels: [
      PayChannelEnum.WX_PUB,
      PayChannelEnum.WX_LITE,
      PayChannelEnum.WX_APP,
      PayChannelEnum.WX_NATIVE,
      PayChannelEnum.WX_WAP,
      PayChannelEnum.WX_BAR,
    ],
  },
  {
    title: '其它支付',
    channels: [
      PayChannelEnum.WALLET,
      PayChannelEnum.MOCK,
    ],
  },
] // 渠道分组
const channelMap = computed(() => {
  return list.value.reduce<Record<string, PayChannelRespVO>>((map, item) => {
    if (item.code) {
      map[item.code] = item
    }
    return map
  }, {})
}) // 渠道编码到已配置渠道的映射

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-pay/app/index')
}

/** 加载支付渠道列表 */
async function handleRefresh() {
  if (!props.appId || !hasAccessByCodes(['pay:channel:query'])) return
  list.value = await getChannelList(props.appId) || []
}

/** 按渠道编码查找已配置的支付渠道 */
function getChannel(code: string) {
  return channelMap.value[code]
}

/** 新增或编辑支付渠道 */
function handleForm(code: string) {
  if (!props.appId || !hasAccessByCodes(['pay:channel:query'])) return
  uni.navigateTo({
    url: `/pages-pay/app/channel/form/index?appId=${props.appId}&code=${code}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('pay-channel:reload', handleRefresh)
  handleRefresh()
})

/** 卸载 */
onUnload(() => {
  uni.$off('pay-channel:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="支付渠道配置"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 渠道列表 -->
    <view class="p-24rpx">
      <view
        v-for="group in channelGroups"
        :key="group.title"
        class="mb-32rpx"
      >
        <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
          {{ group.title }}
        </view>
        <view
          v-for="channel in group.channels"
          :key="channel.code"
          class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1">
              <view class="text-30rpx text-[#333] font-semibold">
                {{ channel.name }}
              </view>
              <view class="mt-6rpx text-24rpx text-[#999]">
                {{ channel.code }}
              </view>
            </view>
            <dict-tag
              v-if="getChannel(channel.code)?.id"
              :type="DICT_TYPE.COMMON_STATUS"
              :value="getChannel(channel.code)?.status"
            />
            <wd-tag v-else type="warning">
              未配置
            </wd-tag>
          </view>
          <view class="flex items-center justify-between">
            <view class="flex text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">渠道费率：</text>
              <text>{{ getChannel(channel.code)?.feeRate ?? 0 }}%</text>
            </view>
            <wd-button
              v-if="hasAccessByCodes([getChannel(channel.code)?.id ? 'pay:channel:update' : 'pay:channel:create'])"
              size="small"
              type="primary"
              @click="handleForm(channel.code)"
            >
              {{ getChannel(channel.code)?.id ? '编辑配置' : '新增配置' }}
            </wd-button>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>
