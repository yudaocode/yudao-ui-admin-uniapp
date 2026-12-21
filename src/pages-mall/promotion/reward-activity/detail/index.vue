<!-- 满减送活动详情页 -->
<script lang="ts" setup>
import type { CouponTemplateRespVO } from '@/api/mall/promotion/coupon/coupon-template'
import type { RewardActivityRespVO } from '@/api/mall/promotion/reward'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { parseId } from '@/utils/id'
import { getCouponTemplateList } from '@/api/mall/promotion/coupon/coupon-template'
import { closeRewardActivity, deleteRewardActivity, getRewardActivity } from '@/api/mall/promotion/reward'
import { useAccess } from '@/hooks/useAccess'
import { formatDisplayMoney, formatFenToYuan } from '@/utils/number'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, PromotionConditionTypeEnum, PromotionProductScopeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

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
const detailData = ref<Partial<RewardActivityRespVO>>({})
const couponTemplates = ref<CouponTemplateRespVO[]>([]) // 优惠券模板列表（用于赠券名称回显）
const deleting = ref(false)
const closing = ref(false)
const conditionTypeLabel = computed(() => detailData.value.conditionType === PromotionConditionTypeEnum.COUNT ? '满件数' : '满金额')
const productScopeLabel = computed(() => ({ [PromotionProductScopeEnum.ALL]: '全部商品', [PromotionProductScopeEnum.SPU]: '指定商品', [PromotionProductScopeEnum.CATEGORY]: '指定分类' } as Record<number, string>)[detailData.value.productScope ?? PromotionProductScopeEnum.ALL])

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/reward-activity/index')
}

/** 条件值文案：满金额转元、满件数为整数 */
function formatLimit(limit?: number) {
  if (limit == null) {
    return ''
  }
  return detailData.value.conditionType === PromotionConditionTypeEnum.COUNT ? `${limit} 件` : `${formatFenToYuan(limit)} 元`
}

/** 规则赠送的优惠券（模板编号 + 数量）数组 */
function couponCounts(rule: NonNullable<RewardActivityRespVO['rules']>[number]) {
  return Object.entries(rule.giveCouponTemplateCounts || {}).map(([templateId, count]) => ({
    templateId: parseId(templateId) as number,
    count: Number(count) || 0,
  }))
}

/** 优惠券模板名称 */
function couponLabel(templateId: number) {
  return couponTemplates.value.find(item => item.id === templateId)?.name || `模板 #${templateId}`
}

/** 加载满减送活动详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getRewardActivity(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑满减送活动 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-mall/promotion/reward-activity/form/index?id=${id}` })
}

/** 关闭活动 */
async function handleClose() {
  try {
    await dialog.confirm({ title: '提示', msg: '确定要关闭该活动吗？' })
  } catch {
    return
  }
  closing.value = true
  try {
    await closeRewardActivity(props.id)
    toast.success('关闭成功')
    uni.$emit('mall:promotion-reward-activity:reload')
    await getDetail()
  } finally {
    closing.value = false
  }
}

/** 删除满减送活动 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该满减送活动吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteRewardActivity(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-reward-activity:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 加载优惠券模板（用于赠券名称回显） */
async function loadCouponTemplates() {
  const templateIds = new Set<number>()
  detailData.value.rules?.forEach((rule) => {
    Object.keys(rule.giveCouponTemplateCounts || {}).forEach(id => templateIds.add(parseId(id) as number))
  })
  couponTemplates.value = templateIds.size
    ? await getCouponTemplateList(Array.from(templateIds))
    : []
}

/** 加载完整详情 */
async function loadDetail() {
  await getDetail()
  await loadCouponTemplates()
}

/** 初始化 */
onMounted(async () => {
  await loadDetail()
  uni.$on('mall:promotion-reward-activity:reload', loadDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-reward-activity:reload', loadDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="满减送详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y>
      <view class="p-24rpx">
        <view class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
          <wd-cell-group border>
            <wd-cell title="活动名称" :value="detailData.name" />
            <wd-cell title="活动状态">
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
            </wd-cell>
            <wd-cell title="条件类型" :value="conditionTypeLabel" />
            <wd-cell title="商品范围" :value="productScopeLabel" />
            <wd-cell title="开始时间" :value="formatDateTime(detailData.startTime)" />
            <wd-cell title="结束时间" :value="formatDateTime(detailData.endTime)" />
            <wd-cell title="备注" :value="detailData.remark" />
          </wd-cell-group>
        </view>

        <!-- 优惠规则 -->
        <view v-if="detailData.rules?.length" class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
          <view class="border-b border-[#f0f0f0] px-24rpx py-18rpx text-30rpx text-[#333] font-semibold">
            优惠规则
          </view>
          <view v-for="(rule, index) in detailData.rules" :key="index" class="px-24rpx py-16rpx text-26rpx text-[#666]">
            <view>
              <text>满 {{ formatLimit(rule.limit) }}，减 {{ formatDisplayMoney(rule.discountPrice) }}</text>
              <text v-if="rule.freeDelivery">，包邮</text>
              <text v-if="rule.point">，送 {{ rule.point }} 积分</text>
            </view>
            <view v-if="couponCounts(rule).length" class="mt-6rpx text-24rpx text-[#999]">
              赠送优惠券：{{ couponCounts(rule).map(item => `${couponLabel(item.templateId)}×${item.count}`).join('、') }}
            </view>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['promotion:reward-activity:update', 'promotion:reward-activity:delete', 'promotion:reward-activity:close'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['promotion:reward-activity:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:reward-activity:close'])" class="flex-1" type="info" :loading="closing" @click="handleClose">
          关闭活动
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:reward-activity:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
