<!-- 仓库详情页 -->
<script lang="ts" setup>
import type { MesWmWarehouseRespVO } from '@/api/mes/wm/warehouse'

import { onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteWarehouse, getWarehouse } from '@/api/mes/wm/warehouse'
import { getSimpleUserList } from '@/api/system/user'
import { useAccess } from '@/hooks/useAccess'
import BarcodeDetailPopup from '@/pages-mes/wm/barcode/components/barcode-detail-popup.vue'
import { delay, navigateBackPlus } from '@/utils'
import { BarcodeBizTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

/** 仓库详情（chargeUserName 为前端按用户列表回填） */
type WarehouseDetail = MesWmWarehouseRespVO & { chargeUserName?: string | null }

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<WarehouseDetail>()
const deleting = ref(false)
const barcodeDetailPopupRef = ref<InstanceType<typeof BarcodeDetailPopup>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/warehouse/index')
}

/** 加载仓库详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    const [data, users] = await Promise.all([
      getWarehouse(props.id as number),
      getSimpleUserList(),
    ])
    const chargeUser = users.find(user => user.id === data.chargeUserId)
    detailData.value = { ...data, chargeUserName: chargeUser?.nickname || null }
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
    BarcodeBizTypeEnum.WAREHOUSE,
    detailData.value.code,
    detailData.value.name,
  )
}

/** 查看库区 */
function handleLocation() {
  if (!detailData.value?.id) {
    return
  }
  uni.navigateTo({ url: `/pages-mes/wm/warehouse/location/index?warehouseId=${detailData.value.id}` })
}

/** 编辑仓库 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-mes/wm/warehouse/form/index?id=${id}` })
}

/** 删除仓库 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该仓库吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteWarehouse(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:warehouse:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar title="仓库详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="仓库编码" :value="detailData?.code" />
        <wd-cell title="仓库名称" :value="detailData?.name" />
        <wd-cell title="负责人" :value="detailData?.chargeUserName" />
        <wd-cell title="仓库地址" :value="detailData?.address" />
        <wd-cell title="面积" :value="detailData?.area != null ? `${detailData.area} ㎡` : ''" />
        <wd-cell title="是否冻结" :value="detailData?.frozen ? '是' : '否'" />
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="detailData" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['mes:wm-warehouse:query'])"
          class="flex-1"
          variant="plain"
          @click="handleLocation"
        >
          库区
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['mes:wm-barcode:query'])"
          class="flex-1"
          variant="plain"
          @click="handleBarcode"
        >
          条码
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:wm-warehouse:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:wm-warehouse:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>

    <!-- 条码详情弹窗 -->
    <BarcodeDetailPopup ref="barcodeDetailPopupRef" />
  </view>
</template>
