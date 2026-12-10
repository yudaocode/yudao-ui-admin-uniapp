<!-- 工具详情页 -->
<script lang="ts" setup>
import type { MesTmToolRespVO } from '@/api/mes/tm/tool'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'

import { deleteTool, getTool } from '@/api/mes/tm/tool'
import { useAccess } from '@/hooks/useAccess'
import BarcodeDetailPopup from '@/pages-mes/wm/barcode/components/barcode-detail-popup.vue'
import { delay, navigateBackPlus } from '@/utils'
import { BarcodeBizTypeEnum, DICT_TYPE, MesMaintenTypeEnum } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'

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
const detailData = ref<MesTmToolRespVO>()
const deleting = ref(false)
const barcodeDetailPopupRef = ref<InstanceType<typeof BarcodeDetailPopup>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/tm/tool/index')
}

/** 加载工具详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getTool(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑工具 */
function handleEdit() {
  uni.navigateTo({ url: `/pages-mes/tm/tool/form/index?id=${props.id}` })
}

/** 查看条码 */
function handleBarcode() {
  if (!detailData.value?.id) {
    return
  }
  barcodeDetailPopupRef.value?.openByBusiness(
    detailData.value.id,
    BarcodeBizTypeEnum.TOOL,
    detailData.value.code,
    detailData.value.name,
  )
}

/** 格式化下次保养 */
function formatNextMainten(data?: MesTmToolRespVO) {
  if (data?.maintenType === MesMaintenTypeEnum.REGULAR) {
    return formatDate(data.nextMaintenDate) || '-'
  }
  if (data?.maintenType === MesMaintenTypeEnum.USAGE) {
    return data.nextMaintenPeriod != null ? `${data.nextMaintenPeriod} 次` : '-'
  }
  return '-'
}

/** 删除工具 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该工具吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteTool(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:tm:tool:reload')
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
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar title="工具详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="工具编码" :value="detailData?.code || '-'" />
        <wd-cell title="工具名称" :value="detailData?.name || '-'" />
        <wd-cell title="品牌" :value="detailData?.brand || '-'" />
        <wd-cell title="型号规格" :value="detailData?.specification || '-'" />
        <wd-cell title="工具类型" :value="detailData?.toolTypeName || '-'" />
        <wd-cell title="库存数量" :value="detailData?.quantity ?? '-'" />
        <wd-cell title="可用数量" :value="detailData?.availableQuantity ?? '-'" />
        <wd-cell title="保养维护类型">
          <dict-tag v-if="detailData?.maintenType != null" :type="DICT_TYPE.MES_TM_MAINTEN_TYPE" :value="detailData.maintenType" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="下次保养" :value="formatNextMainten(detailData)" />
        <wd-cell title="状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_TM_TOOL_STATUS" :value="detailData.status" /><text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="detailData" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" variant="plain" @click="handleBarcode">
          条码
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:tm-tool:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:tm-tool:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>

    <!-- 条码详情弹窗 -->
    <BarcodeDetailPopup ref="barcodeDetailPopupRef" />
  </view>
</template>
