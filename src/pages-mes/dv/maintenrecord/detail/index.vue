<!-- 保养记录详情页 -->
<script lang="ts" setup>
import type { MesDvMaintenRecordRespVO } from '@/api/mes/dv/mainten-record'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { deleteMaintenRecord, getMaintenRecord, submitMaintenRecord } from '@/api/mes/dv/mainten-record'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesDvMaintenRecordStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import MaintenRecordLineList from '../components/mainten-record-line-list.vue'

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
const detailData = ref<MesDvMaintenRecordRespVO>()
const deleting = ref(false)
const submitting = ref(false)
const canUpdatePrepare = computed(() => (
  hasAccessByCodes(['mes:dv-mainten-record:update'])
  && detailData.value?.status === MesDvMaintenRecordStatusEnum.PREPARE
))
const canDeletePrepare = computed(() => (
  hasAccessByCodes(['mes:dv-mainten-record:delete'])
  && detailData.value?.status === MesDvMaintenRecordStatusEnum.PREPARE
))
const canSubmitPrepare = computed(() => (
  hasAccessByCodes(['mes:dv-mainten-record:update'])
  && detailData.value?.status === MesDvMaintenRecordStatusEnum.PREPARE
))
const hasFooter = computed(() => canUpdatePrepare.value || canDeletePrepare.value || canSubmitPrepare.value)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/dv/maintenrecord/index')
}

/** 加载保养记录详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getMaintenRecord(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑保养记录 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({
    url: `/pages-mes/dv/maintenrecord/form/index?id=${props.id}`,
  })
}

/** 删除保养记录 */
async function handleDelete() {
  if (!props.id || !detailData.value) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除「${detailData.value.machineryCode || detailData.value.machineryName || detailData.value.id}」吗？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteMaintenRecord(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:dv:maintenrecord:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 提交保养记录 */
async function handleSubmitRecord() {
  if (!props.id) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认提交该保养记录？提交后将不能修改。',
    })
  } catch {
    return
  }
  submitting.value = true
  try {
    await submitMaintenRecord(props.id as number)
    toast.success('提交成功')
    uni.$emit('mes:dv:maintenrecord:reload')
    await getDetail()
  } finally {
    submitting.value = false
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
      title="MES 保养记录详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="设备编码" :value="detailData?.machineryCode || '-'" />
        <wd-cell title="设备名称" :value="detailData?.machineryName || '-'" />
        <wd-cell title="品牌" :value="detailData?.machineryBrand || '-'" />
        <wd-cell title="规格型号" :value="detailData?.machinerySpecification || '-'" />
        <wd-cell title="计划编码" :value="detailData?.planCode || '-'" />
        <wd-cell title="计划名称" :value="detailData?.planName || '-'" />
        <wd-cell title="保养时间" :value="formatDateTime(detailData?.maintenTime) || '-'" />
        <wd-cell title="保养人" :value="detailData?.nickname || '-'" />
        <wd-cell title="状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_MAINTEN_RECORD_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
      </wd-cell-group>
      <MaintenRecordLineList v-if="props.id" :record-id="parseId(props.id) as number" readonly />
      <view class="h-180rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="hasFooter" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="canUpdatePrepare"
          class="flex-1"
          type="warning"
          @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="canDeletePrepare"
          class="flex-1"
          type="danger"
          :loading="deleting"
          @click="handleDelete"
        >
          删除
        </wd-button>
        <wd-button
          v-if="canSubmitPrepare"
          class="flex-1"
          type="success"
          :loading="submitting"
          @click="handleSubmitRecord"
        >
          提交
        </wd-button>
      </view>
    </view>
  </view>
</template>
