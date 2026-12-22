<!-- 限时折扣活动详情页 -->
<script lang="ts" setup>
import type { DiscountActivityRespVO } from '@/api/mall/promotion/discount'
import type { SpuSkuViewField } from '@/pages-mall/promotion/components/spu-sku-view.vue'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { closeDiscountActivity, deleteDiscountActivity, getDiscountActivity } from '@/api/mall/promotion/discount'
import { getDictLabel } from '@/hooks/useDict'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, PromotionDiscountTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import SpuSkuView from '@/pages-mall/promotion/components/spu-sku-view.vue'
import { parseId } from '@/utils/id'

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<Partial<DiscountActivityRespVO>>({})
const deleting = ref(false)
const closing = ref(false)

const productFields: SpuSkuViewField[] = [
  { label: '优惠类型', formatter: product => getDictLabel(DICT_TYPE.PROMOTION_DISCOUNT_TYPE, product.discountType) },
  { label: '优惠金额', prop: 'discountPrice', type: 'money', show: product => product.discountType === PromotionDiscountTypeEnum.PRICE },
  { label: '折扣', prop: 'discountPercent', type: 'percentScaled', show: product => product.discountType === PromotionDiscountTypeEnum.PERCENT },
] // 优惠商品每个 SKU 展示的活动字段

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/discount-activity/index')
}

/** 加载限时折扣活动详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  let data: DiscountActivityRespVO | null
  try {
    toast.loading('加载中...')
    data = await getDiscountActivity(props.id)
  } finally {
    toast.close()
  }
  if (!data) {
    detailData.value = {}
    toast.warning('记录不存在或已删除')
    return delay(handleBack)
  }
  detailData.value = data
}

/** 编辑限时折扣活动 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-mall/promotion/discount-activity/form/index?id=${id}` })
}

/** 关闭活动 */
async function handleClose() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要关闭该活动吗？' })
  } catch {
    return
  }
  closing.value = true
  try {
    await closeDiscountActivity(props.id)
    toast.success('关闭成功')
    uni.$emit('mall:promotion-discount-activity:reload')
    await getDetail()
  } finally {
    closing.value = false
  }
}

/** 删除限时折扣活动 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该限时折扣活动吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteDiscountActivity(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-discount-activity:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('mall:promotion-discount-activity:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-discount-activity:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="限时折扣详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y>
      <view class="p-24rpx">
        <view class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
          <wd-cell-group border>
            <wd-cell title="活动编号" :value="detailData.id" />
            <wd-cell title="活动名称" :value="detailData.name" />
            <wd-cell title="活动状态">
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
            </wd-cell>
            <wd-cell title="开始时间" :value="formatDateTime(detailData.startTime)" />
            <wd-cell title="结束时间" :value="formatDateTime(detailData.endTime)" />
            <wd-cell title="备注" :value="detailData.remark" />
            <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime)" />
          </wd-cell-group>
        </view>

        <!-- 优惠商品 -->
        <view v-if="detailData.products?.length" class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
          <view class="border-b border-[#f0f0f0] px-24rpx py-18rpx text-30rpx text-[#333] font-semibold">
            优惠商品
          </view>
          <view class="p-16rpx">
            <SpuSkuView :products="detailData.products" :fields="productFields" />
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="detailData.id && hasAccessByCodes(['promotion:discount-activity:update', 'promotion:discount-activity:delete', 'promotion:discount-activity:close'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['promotion:discount-activity:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:discount-activity:close'])" class="flex-1" type="info" :loading="closing" @click="handleClose">
          关闭活动
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:discount-activity:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
