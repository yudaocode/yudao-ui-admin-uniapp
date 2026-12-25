<!-- 运费模板详情页 -->
<script lang="ts" setup>
import type { DeliveryExpressTemplateDetailRespVO } from '@/api/mall/trade/delivery/express-template'
import type { AreaNodeRespVO } from '@/api/system/area'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteDeliveryExpressTemplate, getDeliveryExpressTemplate } from '@/api/mall/trade/delivery/express-template'
import { getAreaTree } from '@/api/system/area'
import { useAccess } from '@/hooks/useAccess'
import { getDictLabel } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { formatFenToYuan } from '@/utils/number'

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
// 详情 VO 不含 createTime，沿用原页面展示（后端未返回时显示 -）
const detailData = ref<Partial<DeliveryExpressTemplateDetailRespVO> & { createTime?: string }>({})
const deleting = ref(false)

const regionPopupVisible = ref(false) // 区域明细弹窗
const regionPopupType = ref<'charge' | 'free'>('charge') // 当前查看的区域类型
const areaNameMap = ref(new Map<number, string>()) // 地区 id→名称

const regionPopupTitle = computed(() => regionPopupType.value === 'charge' ? '计费区域' : '包邮区域')
const regionPopupItems = computed(() => {
  const list = (regionPopupType.value === 'charge' ? detailData.value.charges : detailData.value.frees) || []
  return (list as any[]).map((item) => {
    const areaText = (item.areaIds || []).map((id: number) => areaNameMap.value.get(id) || id).join('、')
    const ruleText = regionPopupType.value === 'charge'
      ? `首件 ${item.startCount ?? 0} 件 ${formatFenToYuan(item.startPrice)} 元，续件 ${item.extraCount ?? 0} 件 ${formatFenToYuan(item.extraPrice)} 元`
      : `满 ${item.freeCount ?? 0} 件 ${formatFenToYuan(item.freePrice)} 元包邮`
    return {
      areaText,
      ruleText,
    }
  })
}) // 弹窗区域明细（地区名 + 规则，金额分→元）

/** 打开区域明细弹窗 */
function openRegionPopup(type: 'charge' | 'free') {
  regionPopupType.value = type
  regionPopupVisible.value = true
}

/** 递归展平地区树为 id→名称映射 */
function flattenArea(list: AreaNodeRespVO[]) {
  for (const area of list || []) {
    areaNameMap.value.set(area.id, area.name)
    if (area.children?.length) {
      flattenArea(area.children)
    }
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/trade/delivery/express-template/index')
}

/** 加载详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getDeliveryExpressTemplate(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-mall/trade/delivery/express-template/form/index?id=${id}` })
}

/** 删除 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该运费模板吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteDeliveryExpressTemplate(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mall:delivery-express-template:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  flattenArea(await getAreaTree())
  await getDetail()
  uni.$on('mall:delivery-express-template:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:delivery-express-template:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="运费模板详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="模板名称" :value="detailData.name" />
      <wd-cell title="计费方式" :value="getDictLabel(DICT_TYPE.EXPRESS_CHARGE_MODE, detailData.chargeMode)" />
      <wd-cell title="排序" :value="detailData.sort" />
      <!-- 区域计费：展示条数，点击弹出明细 -->
      <wd-cell
        title="计费区域"
        :value="detailData.charges?.length ? `${detailData.charges.length} 个区域` : ''"
        :is-link="!!detailData.charges?.length"
        @click="detailData.charges?.length && openRegionPopup('charge')"
      />
      <wd-cell
        title="包邮区域"
        :value="detailData.frees?.length ? `${detailData.frees.length} 个区域` : ''"
        :is-link="!!detailData.frees?.length"
        @click="detailData.frees?.length && openRegionPopup('free')"
      />
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime)" />
    </wd-cell-group>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['trade:delivery:express-template:update', 'trade:delivery:express-template:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['trade:delivery:express-template:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['trade:delivery:express-template:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>

    <!-- 区域计费明细弹窗 -->
    <wd-popup v-model="regionPopupVisible" position="bottom" round safe-area-inset-bottom>
      <view class="max-h-[70vh] overflow-y-auto p-32rpx">
        <view class="mb-24rpx text-center text-32rpx text-[#333] font-semibold">
          {{ regionPopupTitle }}
        </view>
        <view v-if="regionPopupItems.length" class="flex flex-col gap-16rpx">
          <view v-for="(item, index) in regionPopupItems" :key="index" class="rounded-12rpx bg-[#f7f8fa] p-20rpx">
            <view class="mb-8rpx text-28rpx text-[#333]">
              {{ item.areaText }}
            </view>
            <view class="text-26rpx text-[#666]">
              {{ item.ruleText }}
            </view>
          </view>
        </view>
        <wd-empty v-else tip="暂无区域" />
      </view>
    </wd-popup>
  </view>
</template>
