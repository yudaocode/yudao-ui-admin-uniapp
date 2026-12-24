<!-- 订单详情页 -->
<script lang="ts" setup>
import type { TradeOrderDetailRespVO, TradeOrderUpdateAddressReqVO } from '@/api/mall/trade/order'
import type { DeliveryExpressSimpleRespVO } from '@/api/mall/trade/delivery/express'

import { computed, onMounted, reactive, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deliveryOrder, getOrderDetail, getOrderExpressTrackList, pickUpOrderById, updateOrderAddress, updateOrderPrice, updateOrderRemark } from '@/api/mall/trade/order'
import { getSimpleDeliveryExpressList } from '@/api/mall/trade/delivery/express'
import { getSimpleDeliveryPickUpStoreList } from '@/api/mall/trade/delivery/pick-up-store'
import { getAreaTree } from '@/api/system/area'
import { getDictLabel } from '@/hooks/useDict'
import { useAccess } from '@/hooks/useAccess'
import { buildStatusOptions } from '@/utils/format'
import { formatDisplayMoney, yuanToFen } from '@/utils/number'
import { navigateBackPlus } from '@/utils'
import { DeliveryTypeEnum, DICT_TYPE, TradeOrderStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailId = computed(() => props.id != null && props.id !== '' ? props.id : undefined) // 订单编号（路由透传）
const detailData = ref<TradeOrderDetailRespVO | null>()
const expressTracks = ref<Record<string, any>[]>([])
const areaTree = ref<any[]>([]) // 地区树（修改地址用）
const submitting = ref(false)

const remarkVisible = ref(false)
const priceVisible = ref(false) // 改价弹窗
const deliveryVisible = ref(false)
const addressVisible = ref(false)
const remarkForm = reactive({ remark: '' })
const priceForm = reactive({ adjustPrice: 0 }) // 改价表单（元）
const deliveryForm = reactive<{ logisticsId?: number, logisticsNo: string }>({ logisticsId: undefined, logisticsNo: '' })
const addressForm = reactive<Record<string, any>>({ receiverName: '', receiverMobile: '', receiverAreaId: undefined, receiverDetailAddress: '' })
const expressPickerVisible = ref(false)
const expressList = ref<DeliveryExpressSimpleRespVO[]>([])
const expressOptions = computed(() => buildStatusOptions(expressList.value))
const expressName = computed(() => expressList.value.find(item => item.id === deliveryForm.logisticsId)?.name || '')
const pickUpStoreList = ref<Record<string, any>[]>([]) // 自提门店列表（解析门店名）
const pickUpStoreName = computed(() => pickUpStoreList.value.find(item => item.id === detailData.value?.pickUpStoreId)?.name || '')

/** 选择快递公司：停用的不可选 */
function handleExpressConfirm(id: number) {
  const express = expressOptions.value.find(item => item.id === id)
  if (!express || express.disabled) {
    toast.warning('请选择启用的快递公司')
    return
  }
  deliveryForm.logisticsId = id
}

// 各动作可见性：按权限 + 订单状态 + 配送方式判断
const canRemark = computed(() => !!detailData.value && hasAccessByCodes(['trade:order:update'])) // 备注任意状态可改
const canPrice = computed(() => canRemark.value && detailData.value?.status === TradeOrderStatusEnum.UNPAID) // 待付款可改价
const canDelivery = computed(() => canRemark.value && detailData.value?.status === TradeOrderStatusEnum.UNDELIVERED && detailData.value?.deliveryType === DeliveryTypeEnum.EXPRESS) // 待发货 + 快递
const canAddress = computed(() => canDelivery.value) // 与发货同条件
const canPickUp = computed(() => !!detailData.value && hasAccessByCodes(['trade:order:pick-up']) && detailData.value?.status === TradeOrderStatusEnum.UNDELIVERED && detailData.value?.deliveryType === DeliveryTypeEnum.PICK_UP) // 待发货 + 自提

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/trade/order/index')
}

/** 加载详情 */
async function loadDetail() {
  if (!detailId.value) {
    return
  }
  detailData.value = await getOrderDetail(detailId.value)
  expressTracks.value = detailData.value?.logisticsId ? await getOrderExpressTrackList(detailId.value) : []
}

/** 提交后统一处理：成功提示 + 通知列表刷新 + 重载详情 */
async function afterSubmit() {
  toast.success('操作成功')
  uni.$emit('mall:trade-order:reload')
  await loadDetail()
}

/** 打开备注弹窗 */
function openRemark() {
  remarkForm.remark = detailData.value?.remark || ''
  remarkVisible.value = true
}

/** 修改备注 */
async function handleRemark() {
  if (!remarkForm.remark?.trim()) {
    toast.warning('请输入商家备注')
    return
  }
  submitting.value = true
  try {
    await updateOrderRemark({ id: detailId.value, remark: remarkForm.remark })
    remarkVisible.value = false
    await afterSubmit()
  } finally {
    submitting.value = false
  }
}

/** 打开改价弹窗 */
function openPrice() {
  priceForm.adjustPrice = 0
  priceVisible.value = true
}

/** 订单改价 */
async function handlePrice() {
  if (submitting.value) {
    return
  }
  const adjustPrice = yuanToFen(priceForm.adjustPrice)
  if (adjustPrice === 0) {
    toast.warning('请输入本次调价金额')
    return
  }
  submitting.value = true
  try {
    await updateOrderPrice({ id: detailId.value, adjustPrice })
    priceVisible.value = false
    await afterSubmit()
  } finally {
    submitting.value = false
  }
}

/** 打开发货弹窗 */
function openDelivery() {
  deliveryForm.logisticsId = detailData.value?.logisticsId
  deliveryForm.logisticsNo = detailData.value?.logisticsNo || ''
  deliveryVisible.value = true
}

/** 订单发货 */
async function handleDelivery() {
  if (!deliveryForm.logisticsId) {
    toast.warning('请选择快递公司')
    return
  }
  if (!deliveryForm.logisticsNo?.trim()) {
    toast.warning('请输入快递单号')
    return
  }
  submitting.value = true
  try {
    await deliveryOrder({ id: detailId.value, logisticsId: deliveryForm.logisticsId ?? null, logisticsNo: deliveryForm.logisticsNo })
    deliveryVisible.value = false
    await afterSubmit()
  } finally {
    submitting.value = false
  }
}

/** 打开改地址弹窗 */
function openAddress() {
  addressForm.receiverName = detailData.value?.receiverName || ''
  addressForm.receiverMobile = detailData.value?.receiverMobile || ''
  addressForm.receiverAreaId = detailData.value?.receiverAreaId
  addressForm.receiverDetailAddress = detailData.value?.receiverDetailAddress || ''
  addressVisible.value = true
}

/** 修改地址 */
async function handleAddress() {
  if (!addressForm.receiverName?.trim() || !addressForm.receiverMobile?.trim() || addressForm.receiverAreaId == null || !addressForm.receiverDetailAddress?.trim()) {
    toast.warning('请完善收货信息')
    return
  }
  submitting.value = true
  try {
    await updateOrderAddress({ id: detailId.value, ...addressForm } as TradeOrderUpdateAddressReqVO)
    addressVisible.value = false
    await afterSubmit()
  } finally {
    submitting.value = false
  }
}

/** 订单核销（自提） */
async function handlePickUp() {
  try {
    await dialog.confirm({ title: '提示', msg: '确定要核销该订单吗？' })
  } catch {
    return
  }
  submitting.value = true
  try {
    await pickUpOrderById(detailId.value)
    await afterSubmit()
  } finally {
    submitting.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await Promise.all([
    loadDetail(),
    getAreaTree().then((list) => {
      areaTree.value = list
    }),
    getSimpleDeliveryExpressList().then((list) => {
      expressList.value = list
    }),
    getSimpleDeliveryPickUpStoreList().then((list) => {
      pickUpStoreList.value = list
    }),
  ])
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="订单详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <view v-if="detailData" class="p-24rpx">
        <view class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0">
              <view class="truncate text-32rpx text-[#333] font-semibold">
                {{ detailData.no }}
              </view>
              <view class="mt-8rpx text-24rpx text-[#999]">
                下单时间：{{ formatDateTime(detailData.createTime) }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.TRADE_ORDER_STATUS" :value="detailData.status" />
          </view>
          <view class="grid grid-cols-2 gap-x-20rpx gap-y-12rpx text-26rpx">
            <view><text class="text-[#999]">买家：</text>{{ detailData.user?.nickname }}</view>
            <view><text class="text-[#999]">来源：</text>{{ getDictLabel(DICT_TYPE.TERMINAL, detailData.terminal) }}</view>
            <view><text class="text-[#999]">类型：</text>{{ getDictLabel(DICT_TYPE.TRADE_ORDER_TYPE, detailData.type) }}</view>
            <view><text class="text-[#999]">支付：</text>{{ detailData.payStatus ? '已支付' : '未支付' }}</view>
            <view v-if="detailData.brokerageUser">
              <text class="text-[#999]">推广用户：</text>{{ detailData.brokerageUser.nickname }}
            </view>
            <view v-if="detailData.payOrderId">
              <text class="text-[#999]">支付单号：</text>{{ detailData.payOrderId }}
            </view>
          </view>
        </view>

        <view class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
          <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
            金额信息
          </view>
          <view class="grid grid-cols-2 gap-x-20rpx gap-y-12rpx text-26rpx">
            <view><text class="text-[#999]">商品原价：</text>{{ formatDisplayMoney(detailData.totalPrice) }}</view>
            <view><text class="text-[#999]">运费：</text>{{ formatDisplayMoney(detailData.deliveryPrice) }}</view>
            <view><text class="text-[#999]">优惠金额：</text>{{ formatDisplayMoney(detailData.discountPrice) }}</view>
            <view><text class="text-[#999]">优惠券：</text>{{ formatDisplayMoney(detailData.couponPrice) }}</view>
            <view><text class="text-[#999]">积分抵扣：</text>{{ formatDisplayMoney(detailData.pointPrice) }}</view>
            <view><text class="text-[#999]">VIP 优惠：</text>{{ formatDisplayMoney(detailData.vipPrice) }}</view>
            <view><text class="text-[#999]">订单调价：</text>{{ formatDisplayMoney(detailData.adjustPrice) }}</view>
            <view class="text-[#fa4350] font-semibold">
              <text>实付：</text>{{ formatDisplayMoney(detailData.payPrice) }}
            </view>
          </view>
        </view>

        <view class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
          <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
            收货与配送
          </view>
          <view class="text-26rpx text-[#333] space-y-10rpx">
            <view><text class="text-[#999]">配送方式：</text>{{ getDictLabel(DICT_TYPE.TRADE_DELIVERY_TYPE, detailData.deliveryType) }}</view>
            <view v-if="detailData.deliveryType === DeliveryTypeEnum.PICK_UP">
              <text class="text-[#999]">自提门店：</text>{{ pickUpStoreName }}
            </view>
            <view v-if="detailData.deliveryTime">
              <text class="text-[#999]">发货时间：</text>{{ formatDateTime(detailData.deliveryTime) }}
            </view>
            <view><text class="text-[#999]">收件人：</text>{{ detailData.receiverName }}</view>
            <view><text class="text-[#999]">联系电话：</text>{{ detailData.receiverMobile }}</view>
            <view><text class="text-[#999]">收货地址：</text>{{ detailData.receiverAreaName || '' }} {{ detailData.receiverDetailAddress || '' }}</view>
            <view v-if="detailData.pickUpVerifyCode">
              <text class="text-[#999]">核销码：</text>{{ detailData.pickUpVerifyCode }}
            </view>
            <view v-if="detailData.logisticsNo">
              <text class="text-[#999]">物流单号：</text>{{ detailData.logisticsNo }}
            </view>
            <view v-if="expressTracks.length">
              <text class="text-[#999]">物流轨迹：</text>
              <view class="mt-8rpx rounded-8rpx bg-[#f8f8f8] p-16rpx">
                <view v-for="(item, index) in expressTracks" :key="index" class="mb-8rpx last:mb-0">
                  {{ item.time || item.createTime || '' }} {{ item.content || item.context || '' }}
                </view>
              </view>
            </view>
          </view>
        </view>

        <view class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
          <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
            商品明细
          </view>
          <view
            v-for="item in detailData.items || []"
            :key="item.id"
            class="mb-16rpx flex gap-20rpx rounded-8rpx bg-[#f8f8f8] p-16rpx last:mb-0"
          >
            <wd-img
              v-if="item.picUrl"
              :src="item.picUrl"
              width="112rpx" height="112rpx" radius="8rpx" mode="aspectFill"
              enable-preview
            />
            <view class="min-w-0 flex-1">
              <view class="line-clamp-2 text-28rpx text-[#333] font-semibold">
                {{ item.spuName }}
              </view>
              <view class="mt-8rpx text-24rpx text-[#777]">
                x{{ item.count || 0 }} / {{ formatDisplayMoney(item.payPrice) }}
              </view>
              <view v-if="item.properties?.length" class="mt-8rpx text-22rpx text-[#999]">
                {{ item.properties.map(prop => `${prop.propertyName}:${prop.valueName}`).join('；') }}
              </view>
            </view>
          </view>
        </view>

        <view class="mb-160rpx rounded-12rpx bg-white p-24rpx shadow-sm">
          <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
            备注与日志
          </view>
          <view class="mb-16rpx rounded-8rpx bg-[#f8f8f8] p-16rpx text-26rpx">
            <view><text class="text-[#999]">买家留言：</text>{{ detailData.userRemark }}</view>
            <view class="mt-8rpx">
              <text class="text-[#999]">商家备注：</text>{{ detailData.remark }}
            </view>
          </view>
          <view v-for="(log, index) in detailData.logs || []" :key="index" class="mb-12rpx text-24rpx text-[#666] last:mb-0">
            <text class="text-[#999]">{{ formatDateTime(log.createTime) }}</text>
            <text class="ml-12rpx">{{ log.content }}</text>
          </view>
        </view>
      </view>

      <wd-empty v-else icon="content" tip="订单不存在" />
    </scroll-view>

    <!-- 底部操作按钮：按状态/权限显式展示，每个动作各自的按钮 + 处理函数 -->
    <view v-if="detailData && (canRemark || canPrice || canDelivery || canAddress || canPickUp)" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="canRemark" class="flex-1" type="warning" @click="openRemark">
          备注
        </wd-button>
        <wd-button v-if="canPrice" class="flex-1" type="primary" @click="openPrice">
          改价
        </wd-button>
        <wd-button v-if="canDelivery" class="flex-1" type="primary" @click="openDelivery">
          发货
        </wd-button>
        <wd-button v-if="canAddress" class="flex-1" @click="openAddress">
          改地址
        </wd-button>
        <wd-button v-if="canPickUp" class="flex-1" type="success" :loading="submitting" @click="handlePickUp">
          核销
        </wd-button>
      </view>
    </view>

    <!-- 修改备注 -->
    <wd-popup v-model="remarkVisible" position="bottom" closable custom-style="border-radius: 24rpx 24rpx 0 0;" @close="remarkVisible = false">
      <view class="p-24rpx">
        <view class="mb-24rpx text-32rpx text-[#333] font-semibold">
          修改备注
        </view>
        <wd-textarea v-model="remarkForm.remark" clearable :maxlength="2000" placeholder="请输入商家备注" />
        <view class="mt-24rpx flex gap-20rpx">
          <wd-button class="flex-1" variant="plain" @click="remarkVisible = false">
            取消
          </wd-button>
          <wd-button class="flex-1" type="primary" :loading="submitting" @click="handleRemark">
            确定
          </wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 订单改价 -->
    <wd-popup v-model="priceVisible" position="bottom" closable custom-style="border-radius: 24rpx 24rpx 0 0;" @close="priceVisible = false">
      <view class="p-24rpx">
        <view class="mb-24rpx text-32rpx text-[#333] font-semibold">
          订单改价
        </view>
        <view class="mb-12rpx flex items-center gap-16rpx">
          <text class="shrink-0 text-28rpx text-[#666]">订单调价</text>
          <wd-input-number v-model="priceForm.adjustPrice" :min="-999999" :step="0.01" :precision="2" />
        </view>
        <view class="text-24rpx text-[#999]">
          正数加价，负数减价（单位：元）
        </view>
        <view class="mt-24rpx flex gap-20rpx">
          <wd-button class="flex-1" variant="plain" @click="priceVisible = false">
            取消
          </wd-button>
          <wd-button class="flex-1" type="primary" :loading="submitting" @click="handlePrice">
            确定
          </wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 订单发货 -->
    <wd-popup v-model="deliveryVisible" position="bottom" closable custom-style="border-radius: 24rpx 24rpx 0 0;" @close="deliveryVisible = false">
      <view class="p-24rpx">
        <view class="mb-24rpx text-32rpx text-[#333] font-semibold">
          订单发货
        </view>
        <view class="mb-16rpx flex items-center gap-16rpx">
          <text class="w-160rpx shrink-0 text-28rpx text-[#666]">快递公司</text>
          <view class="min-w-0 flex-1" @click="expressPickerVisible = true">
            <wd-input :model-value="expressName" readonly placeholder="请选择快递公司" />
          </view>
        </view>
        <view class="flex items-center gap-16rpx">
          <text class="w-160rpx shrink-0 text-28rpx text-[#666]">快递单号</text>
          <wd-input v-model="deliveryForm.logisticsNo" class="min-w-0 flex-1" clearable placeholder="请输入快递单号" />
        </view>
        <view class="mt-24rpx flex gap-20rpx">
          <wd-button class="flex-1" variant="plain" @click="deliveryVisible = false">
            取消
          </wd-button>
          <wd-button class="flex-1" type="primary" :loading="submitting" @click="handleDelivery">
            确定
          </wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 快递公司选择器 -->
    <wd-picker
      v-model:visible="expressPickerVisible"
      :model-value="deliveryForm.logisticsId"
      :columns="expressOptions"
      label-key="name"
      value-key="id"
      @confirm="({ value }) => handleExpressConfirm(Number(value[0]))"
    />

    <!-- 修改地址 -->
    <wd-popup v-model="addressVisible" position="bottom" closable custom-style="border-radius: 24rpx 24rpx 0 0;" @close="addressVisible = false">
      <view class="p-24rpx">
        <view class="mb-24rpx text-32rpx text-[#333] font-semibold">
          修改地址
        </view>
        <wd-form :model="addressForm">
          <wd-cell-group border>
            <wd-form-item title="收件人" title-width="180rpx">
              <wd-input v-model="addressForm.receiverName" clearable placeholder="请输入收件人" />
            </wd-form-item>
            <wd-form-item title="手机号" title-width="180rpx">
              <wd-input v-model="addressForm.receiverMobile" clearable placeholder="请输入手机号" />
            </wd-form-item>
            <yd-tree-select
              v-model="addressForm.receiverAreaId"
              label="所在地区"
              label-width="180rpx"
              :data="areaTree"
              placeholder="请选择所在地区"
            />
            <wd-form-item title="详细地址" title-width="180rpx">
              <wd-textarea v-model="addressForm.receiverDetailAddress" clearable :maxlength="2000" placeholder="请输入详细地址" />
            </wd-form-item>
          </wd-cell-group>
        </wd-form>
        <view class="mt-24rpx flex gap-20rpx">
          <wd-button class="flex-1" variant="plain" @click="addressVisible = false">
            取消
          </wd-button>
          <wd-button class="flex-1" type="primary" :loading="submitting" @click="handleAddress">
            确定
          </wd-button>
        </view>
      </view>
    </wd-popup>
  </view>
</template>
