<!-- 砍价活动详情页 -->
<script lang="ts" setup>
import type { BargainActivityRespVO } from '@/api/mall/promotion/bargain'
import type { SpuSkuViewField } from '@/pages-mall/promotion/components/spu-sku-view.vue'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { closeBargainActivity, deleteBargainActivity, getBargainActivity } from '@/api/mall/promotion/bargain'
import { useAccess } from '@/hooks/useAccess'
import { formatDisplayMoney } from '@/utils/format'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import SpuSkuView from '@/pages-mall/promotion/components/spu-sku-view.vue'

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
const detailData = ref<BargainActivityRespVO>({} as BargainActivityRespVO)
const deleting = ref(false)
const closing = ref(false)

const bargainProducts = computed(() => detailData.value.spuId == null
  ? []
  : [{
      spuId: detailData.value.spuId,
      skuId: detailData.value.skuId,
      bargainFirstPrice: detailData.value.bargainFirstPrice,
      bargainMinPrice: detailData.value.bargainMinPrice,
      stock: detailData.value.stock,
    }]) // 砍价为单品、价格/库存在活动级，构造单条 product 复用商品展示
const productFields: SpuSkuViewField[] = [
  { label: '起始价', prop: 'bargainFirstPrice', type: 'money' },
  { label: '底价', prop: 'bargainMinPrice', type: 'money' },
  { label: '库存', prop: 'stock' },
] // 砍价商品每个 SKU 展示的活动字段

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/bargain/activity/index')
}

/** 加载砍价活动详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getBargainActivity(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑砍价活动 */
function handleEdit() {
  uni.navigateTo({ url: `/pages-mall/promotion/bargain/activity/form/index?id=${props.id}` })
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
    await closeBargainActivity(props.id)
    toast.success('关闭成功')
    uni.$emit('mall:promotion-bargain-activity:reload')
    await getDetail()
  } finally {
    closing.value = false
  }
}

/** 删除砍价活动 */
async function handleDelete() {
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该砍价活动吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteBargainActivity(props.id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-bargain-activity:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('mall:promotion-bargain-activity:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-bargain-activity:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="砍价活动详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y>
      <view class="p-24rpx">
        <view class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
          <wd-cell-group border>
            <wd-cell title="活动名称" :value="detailData.name || '-'" />
            <wd-cell title="活动状态">
              <dict-tag v-if="detailData.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="随机最小金额" :value="formatDisplayMoney(detailData.randomMinPrice)" />
            <wd-cell title="随机最大金额" :value="formatDisplayMoney(detailData.randomMaxPrice)" />
            <wd-cell title="总限购" :value="detailData.totalLimitCount != null ? String(detailData.totalLimitCount) : '-'" />
            <wd-cell title="助力人数" :value="detailData.helpMaxCount != null ? String(detailData.helpMaxCount) : '-'" />
            <wd-cell title="帮砍次数" :value="detailData.bargainCount != null ? String(detailData.bargainCount) : '-'" />
            <wd-cell title="开始时间" :value="formatDateTime(detailData.startTime) || '-'" />
            <wd-cell title="结束时间" :value="formatDateTime(detailData.endTime) || '-'" />
          </wd-cell-group>
        </view>

        <!-- 砍价商品 -->
        <view v-if="detailData.spuId != null" class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
          <view class="border-b border-[#f0f0f0] px-24rpx py-18rpx text-30rpx text-[#333] font-semibold">
            砍价商品
          </view>
          <view class="p-16rpx">
            <SpuSkuView :products="bargainProducts" :fields="productFields" />
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['promotion:bargain-activity:update', 'promotion:bargain-activity:delete', 'promotion:bargain-activity:close'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['promotion:bargain-activity:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:bargain-activity:close'])" class="flex-1" type="info" :loading="closing" @click="handleClose">
          关闭活动
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:bargain-activity:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
