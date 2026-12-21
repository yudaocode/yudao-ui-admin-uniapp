<!-- 优惠券详情页 -->
<script lang="ts" setup>
import type { CouponRespVO } from '@/api/mall/promotion/coupon/coupon'

import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteCoupon, getCoupon } from '@/api/mall/promotion/coupon/coupon'
import { useAccess } from '@/hooks/useAccess'
import { parseId } from '@/utils/id'
import { formatDisplayMoney } from '@/utils/number'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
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
const detailData = ref<Partial<CouponRespVO>>({})
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/coupon/index')
}

/** 加载优惠券详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getCoupon(props.id)
  } finally {
    toast.close()
  }
}

/** 删除（回收）优惠券 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要回收该优惠券吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteCoupon(id)
    toast.success('回收成功')
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-coupon:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="优惠券详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="优惠券名称" :value="detailData.name" />
      <wd-cell title="模板编号" :value="detailData.templateId" />
      <wd-cell title="用户编号" :value="detailData.userId" />
      <wd-cell title="优惠类型">
        <dict-tag :type="DICT_TYPE.PROMOTION_DISCOUNT_TYPE" :value="detailData.discountType" />
      </wd-cell>
      <wd-cell title="使用门槛" :value="formatDisplayMoney(detailData.usePrice)" />
      <wd-cell title="优惠金额" :value="formatDisplayMoney(detailData.discountPrice)" />
      <wd-cell title="状态">
        <dict-tag :type="DICT_TYPE.PROMOTION_COUPON_STATUS" :value="detailData.status" />
      </wd-cell>
      <wd-cell title="使用时间" :value="formatDateTime(detailData.useTime)" />
      <wd-cell title="领取时间" :value="formatDateTime(detailData.createTime)" />
    </wd-cell-group>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['promotion:coupon:delete'])" class="yd-detail-footer">
      <wd-button type="danger" block :loading="deleting" @click="handleDelete">
        删除（回收）
      </wd-button>
    </view>
  </view>
</template>
