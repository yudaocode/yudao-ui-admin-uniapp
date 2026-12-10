<!-- 条码详情页 -->
<script lang="ts" setup>
import type { MesWmBarcodeRespVO } from '@/api/mes/wm/barcode'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'

import { deleteBarcode, getBarcode } from '@/api/mes/wm/barcode'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import BarcodePreview from '../components/barcode-preview.vue'

const props = defineProps<{
  id?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<MesWmBarcodeRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/barcode/index')
}

/** 加载条码详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getBarcode(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑条码 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({
    url: `/pages-mes/wm/barcode/form/index?id=${props.id}`,
  })
}

/** 删除条码 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该条码吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteBarcode(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:barcode:reload')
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
    <wd-navbar
      title="MES 条码详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <view class="p-24rpx">
        <BarcodePreview :content="detailData?.content" :format="detailData?.format" />
      </view>
      <wd-cell-group border>
        <wd-cell title="条码格式">
          <dict-tag v-if="detailData?.format != null" :type="DICT_TYPE.MES_WM_BARCODE_FORMAT" :value="detailData.format" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="业务类型">
          <dict-tag v-if="detailData?.bizType != null" :type="DICT_TYPE.MES_WM_BARCODE_BIZ_TYPE" :value="detailData.bizType" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="条码内容" :value="detailData?.content || '-'" />
        <wd-cell title="业务编码" :value="detailData?.bizCode || '-'" />
        <wd-cell title="业务名称" :value="detailData?.bizName || '-'" />
        <wd-cell title="状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>
      <view class="h-180rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['mes:wm-barcode:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['mes:wm-barcode:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
