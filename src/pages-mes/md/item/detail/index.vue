<!-- 物料产品详情页 -->
<script lang="ts" setup>
import type { MesMdItemRespVO } from '@/api/mes/md/item'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { deleteItem, getItem } from '@/api/mes/md/item'
import { useAccess } from '@/hooks/useAccess'
import BarcodeDetailPopup from '@/pages-mes/wm/barcode/components/barcode-detail-popup.vue'
import { delay, navigateBackPlus } from '@/utils'
import { BarcodeBizTypeEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import ItemBatchConfigSection from './modules/item-batch-config-section.vue'
import ItemBomList from './modules/item-bom-list.vue'
import ItemProcessPictureList from './modules/item-process-picture-list.vue'
import ItemSubstituteList from './modules/item-substitute-list.vue'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<MesMdItemRespVO>()
const deleting = ref(false)
const barcodeDetailPopupRef = ref<InstanceType<typeof BarcodeDetailPopup>>()
const tabIndex = ref(0)
const tabs = computed(() => {
  const result = [
    { key: 'basic', title: '基本信息' },
    { key: 'bom', title: 'BOM' },
  ]
  if (detailData.value?.batchFlag) {
    result.push({ key: 'batch', title: '批次属性' })
  }
  result.push({ key: 'substitute', title: '替代品' })
  result.push(
    { key: 'sip', title: 'SIP' },
    { key: 'sop', title: 'SOP' },
  )
  return result
})
const tabType = computed(() => tabs.value[tabIndex.value]?.key || 'basic')

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/md/item/index')
}

/** Tab 切换 */
function handleTabChange({ index }: { index: number }) {
  tabIndex.value = index
}

/** 格式化库存数量 */
function formatStock(value?: number) {
  if (value === undefined || value === null)
    return '-'
  return String(Number(value.toFixed(2)))
}

/** 加载物料产品详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getItem(props.id as number)
  } finally {
    toast.close()
  }
}

/** 查看条码 */
function handleBarcode() {
  if (!detailData.value?.id) {
    return
  }
  barcodeDetailPopupRef.value?.openByBusiness(
    detailData.value.id,
    BarcodeBizTypeEnum.ITEM,
    detailData.value.code,
    detailData.value.name,
  )
}

/** 编辑物料产品 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({ url: `/pages-mes/md/item/form/index?id=${props.id}` })
}

/** 删除物料产品 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该物料产品吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteItem(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:md:item:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="物料产品详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 标签页 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" slidable="always" line-theme="text" @change="handleTabChange">
        <wd-tab v-for="tab in tabs" :key="tab.key" :title="tab.title" />
      </wd-tabs>
    </view>

    <!-- 基本信息 -->
    <scroll-view v-if="tabType === 'basic'" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="物料编码" :value="detailData?.code || '-'" />
        <wd-cell title="物料名称" :value="detailData?.name || '-'" />
        <wd-cell title="规格型号" :value="detailData?.specification || '-'" />
        <wd-cell title="计量单位" :value="detailData?.unitMeasureName || '-'" />
        <wd-cell title="物料分类" :value="detailData?.itemTypeName || '-'" />
        <wd-cell title="物料/产品标识">
          <dict-tag
            v-if="detailData?.itemOrProduct"
            :type="DICT_TYPE.MES_MD_ITEM_OR_PRODUCT"
            :value="detailData.itemOrProduct"
          />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="高值物料">
          <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="String(detailData?.highValue)" />
        </wd-cell>
        <wd-cell title="批次管理">
          <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="String(detailData?.batchFlag)" />
        </wd-cell>
        <wd-cell title="安全库存">
          <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="String(detailData?.safeStockFlag)" />
        </wd-cell>
        <wd-cell v-if="detailData?.safeStockFlag" title="最低库存量" :value="formatStock(detailData?.minStock)" />
        <wd-cell v-if="detailData?.safeStockFlag" title="最高库存量" :value="formatStock(detailData?.maxStock)" />
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>

      <!-- 底部安全区域 -->
      <view class="h-160rpx" />
    </scroll-view>

    <!-- BOM、批次属性、SIP、SOP、替代品 -->
    <ItemBomList v-if="tabType === 'bom' && detailData?.id" :item-id="detailData.id" />
    <ItemBatchConfigSection
      v-if="tabType === 'batch' && detailData?.id"
      :item-id="detailData.id"
      :item-or-product="detailData.itemOrProduct"
    />
    <ItemProcessPictureList v-if="tabType === 'sip' && detailData?.id" :item-id="detailData.id" type="sip" />
    <ItemProcessPictureList v-if="tabType === 'sop' && detailData?.id" :item-id="detailData.id" type="sop" />
    <ItemSubstituteList v-if="tabType === 'substitute'" />

    <!-- 底部操作 -->
    <view v-if="detailData && tabType === 'basic'" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" variant="plain" @click="handleBarcode">
          条码
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['mes:md-item:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['mes:md-item:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>

    <!-- 条码详情弹窗 -->
    <BarcodeDetailPopup ref="barcodeDetailPopupRef" />
  </view>
</template>
