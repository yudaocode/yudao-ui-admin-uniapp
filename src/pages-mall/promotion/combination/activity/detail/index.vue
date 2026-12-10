<!-- 拼团活动详情页 -->
<script lang="ts" setup>
import type { CombinationActivityRespVO } from '@/api/mall/promotion/combination'
import type { SpuSkuViewField } from '@/pages-mall/promotion/components/spu-sku-view.vue'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { closeCombinationActivity, deleteCombinationActivity, getCombinationActivity } from '@/api/mall/promotion/combination'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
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
const detailData = ref<CombinationActivityRespVO>({} as CombinationActivityRespVO)
const deleting = ref(false)
const closing = ref(false)

const productFields: SpuSkuViewField[] = [
  { label: '拼团价', prop: 'combinationPrice', type: 'money' },
] // 拼团商品每个 SKU 展示的活动字段

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/combination/activity/index')
}

/** 加载拼团活动详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getCombinationActivity(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑拼团活动 */
function handleEdit() {
  uni.navigateTo({ url: `/pages-mall/promotion/combination/activity/form/index?id=${props.id}` })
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
    await closeCombinationActivity(props.id)
    toast.success('关闭成功')
    uni.$emit('mall:promotion-combination-activity:reload')
    await getDetail()
  } finally {
    closing.value = false
  }
}

/** 删除拼团活动 */
async function handleDelete() {
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该拼团活动吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteCombinationActivity(props.id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-combination-activity:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('mall:promotion-combination-activity:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-combination-activity:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="拼团活动详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y>
      <view class="p-24rpx">
        <view class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
          <wd-cell-group border>
            <wd-cell title="活动名称" :value="detailData.name || '-'" />
            <wd-cell title="成团人数" :value="detailData.userSize != null ? String(detailData.userSize) : '-'" />
            <wd-cell title="限制时长(时)" :value="detailData.limitDuration != null ? String(detailData.limitDuration) : '-'" />
            <wd-cell title="总限购" :value="detailData.totalLimitCount != null ? String(detailData.totalLimitCount) : '-'" />
            <wd-cell title="单次限购" :value="detailData.singleLimitCount != null ? String(detailData.singleLimitCount) : '-'" />
            <wd-cell title="虚拟成团" :value="detailData.virtualGroup ? '是' : '否'" />
            <wd-cell title="开始时间" :value="formatDateTime(detailData.startTime) || '-'" />
            <wd-cell title="结束时间" :value="formatDateTime(detailData.endTime) || '-'" />
          </wd-cell-group>
        </view>

        <!-- 拼团商品 -->
        <view v-if="detailData.products?.length" class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
          <view class="border-b border-[#f0f0f0] px-24rpx py-18rpx text-30rpx text-[#333] font-semibold">
            拼团商品
          </view>
          <view class="p-16rpx">
            <SpuSkuView :products="detailData.products" :fields="productFields" />
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['promotion:combination-activity:update', 'promotion:combination-activity:delete', 'promotion:combination-activity:close'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['promotion:combination-activity:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:combination-activity:close'])" class="flex-1" type="info" :loading="closing" @click="handleClose">
          关闭活动
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:combination-activity:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
