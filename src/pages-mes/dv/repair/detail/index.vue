<!-- 维修工单详情页 -->
<script lang="ts" setup>
import type { MesDvRepairRespVO } from '@/api/mes/dv/repair'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { deleteRepair, getRepair, submitRepair } from '@/api/mes/dv/repair'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesDvRepairStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import RepairLineList from '../components/repair-line-list.vue'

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
const detailData = ref<MesDvRepairRespVO>()
const deleting = ref(false)
const submitting = ref(false)
const canUpdatePrepare = computed(() => (
  hasAccessByCodes(['mes:dv-repair:update'])
  && detailData.value?.status === MesDvRepairStatusEnum.PREPARE
))
const canDeletePrepare = computed(() => (
  hasAccessByCodes(['mes:dv-repair:delete'])
  && detailData.value?.status === MesDvRepairStatusEnum.PREPARE
))
const canSubmitPrepare = computed(() => (
  hasAccessByCodes(['mes:dv-repair:update'])
  && detailData.value?.status === MesDvRepairStatusEnum.PREPARE
))
const canConfirmRepair = computed(() => (
  hasAccessByCodes(['mes:dv-repair:update'])
  && detailData.value?.status === MesDvRepairStatusEnum.CONFIRMED
))
const canFinishRepair = computed(() => (
  hasAccessByCodes(['mes:dv-repair:update'])
  && detailData.value?.status === MesDvRepairStatusEnum.APPROVING
))
const hasFooter = computed(() => (
  canUpdatePrepare.value
  || canDeletePrepare.value
  || canSubmitPrepare.value
  || canConfirmRepair.value
  || canFinishRepair.value
))

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/dv/repair/index')
}

/** 加载维修工单详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getRepair(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑维修工单 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({
    url: `/pages-mes/dv/repair/form/index?id=${props.id}`,
  })
}

/** 删除维修工单 */
async function handleDelete() {
  if (!props.id || !detailData.value) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除「${detailData.value.code || detailData.value.name || detailData.value.id}」吗？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteRepair(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:dv:repair:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 提交维修工单 */
async function handleSubmitRepair() {
  if (!props.id) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认提交该维修工单？提交后将不能修改。',
    })
  } catch {
    return
  }
  submitting.value = true
  try {
    await submitRepair(props.id as number)
    toast.success('提交成功')
    uni.$emit('mes:dv:repair:reload')
    await getDetail()
  } finally {
    submitting.value = false
  }
}

/** 完成维修 */
function handleConfirm() {
  if (!props.id) return
  uni.navigateTo({
    url: `/pages-mes/dv/repair/form/index?id=${props.id}&mode=confirm`,
  })
}

/** 验收 */
function handleFinish() {
  if (!props.id) return
  uni.navigateTo({
    url: `/pages-mes/dv/repair/form/index?id=${props.id}&mode=finish`,
  })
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
      title="MES 维修工单详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="维修单编号" :value="detailData?.code || '-'" />
        <wd-cell title="维修单名称" :value="detailData?.name || '-'" />
        <wd-cell title="设备编码" :value="detailData?.machineryCode || '-'" />
        <wd-cell title="设备名称" :value="detailData?.machineryName || '-'" />
        <wd-cell title="品牌" :value="detailData?.machineryBrand || '-'" />
        <wd-cell title="规格型号" :value="detailData?.machinerySpecification || '-'" />
        <wd-cell title="报修日期" :value="formatDateTime(detailData?.requireDate) || '-'" />
        <wd-cell title="维修完成日期" :value="formatDateTime(detailData?.finishDate) || '-'" />
        <wd-cell title="维修人员" :value="detailData?.acceptedUserNickname || '-'" />
        <wd-cell title="验收日期" :value="formatDateTime(detailData?.confirmDate) || '-'" />
        <wd-cell title="验收人员" :value="detailData?.confirmUserNickname || '-'" />
        <wd-cell title="维修结果">
          <dict-tag v-if="detailData?.result != null" :type="DICT_TYPE.MES_DV_REPAIR_RESULT" :value="detailData.result" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="单据状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_DV_REPAIR_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
      </wd-cell-group>
      <RepairLineList v-if="props.id" :repair-id="parseId(props.id) as number" readonly />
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
          @click="handleSubmitRepair"
        >
          提交
        </wd-button>
        <wd-button
          v-if="canConfirmRepair"
          class="flex-1"
          type="success"
          @click="handleConfirm"
        >
          完成维修
        </wd-button>
        <wd-button
          v-if="canFinishRepair"
          class="flex-1"
          type="success"
          @click="handleFinish"
        >
          验收
        </wd-button>
      </view>
    </view>
  </view>
</template>
