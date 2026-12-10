<!-- 生产领料详情页 -->
<script lang="ts" setup>
import type { MesWmProductIssueRespVO } from '@/api/mes/wm/product-issue'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { cancelProductIssue, deleteProductIssue, getProductIssue, submitProductIssue } from '@/api/mes/wm/product-issue'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesWmProductIssueStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import ProductIssueLineList from '../components/product-issue-line-list.vue'

/** 生产领料单（workstationCode 为前端展示字段，后端 VO 未返回） */
type ProductIssue = MesWmProductIssueRespVO & { workstationCode?: string }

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
const detailData = ref<ProductIssue>()
const currentId = computed(() => props.id ? props.id as number : undefined) // 当前详情编号
const deleting = ref(false)
const submitting = ref(false)
const canceling = ref(false)
const canUpdatePrepare = computed(() => (
  hasAccessByCodes(['mes:wm-product-issue:update'])
  && detailData.value?.status === MesWmProductIssueStatusEnum.PREPARE
))
const canDeletePrepare = computed(() => (
  hasAccessByCodes(['mes:wm-product-issue:delete'])
  && detailData.value?.status === MesWmProductIssueStatusEnum.PREPARE
))
const canSubmitPrepare = computed(() => (
  hasAccessByCodes(['mes:wm-product-issue:update'])
  && detailData.value?.status === MesWmProductIssueStatusEnum.PREPARE
))
const canStockApproving = computed(() => (
  hasAccessByCodes(['mes:wm-product-issue:update'])
  && detailData.value?.status === MesWmProductIssueStatusEnum.APPROVING
))
const canFinishApproved = computed(() => (
  hasAccessByCodes(['mes:wm-product-issue:finish'])
  && detailData.value?.status === MesWmProductIssueStatusEnum.APPROVED
))
const canCancelActive = computed(() => (
  hasAccessByCodes(['mes:wm-product-issue:update'])
  && (
    detailData.value?.status === MesWmProductIssueStatusEnum.APPROVING
    || detailData.value?.status === MesWmProductIssueStatusEnum.APPROVED
  )
))
const hasFooter = computed(() => (
  canUpdatePrepare.value
  || canDeletePrepare.value
  || canSubmitPrepare.value
  || canStockApproving.value
  || canFinishApproved.value
  || canCancelActive.value
))

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/productissue/index')
}

/** 加载生产领料详情 */
async function getDetail() {
  if (!currentId.value || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getProductIssue(currentId.value)
  } finally {
    toast.close()
  }
}

/** 编辑生产领料 */
function handleEdit() {
  uni.navigateTo({
    url: `/pages-mes/wm/productissue/form/index?id=${currentId.value}`,
  })
}

/** 执行拣货 */
function handleStock() {
  uni.navigateTo({
    url: `/pages-mes/wm/productissue/form/index?id=${currentId.value}&mode=stock`,
  })
}

/** 完成领料 */
function handleFinish() {
  uni.navigateTo({
    url: `/pages-mes/wm/productissue/form/index?id=${currentId.value}&mode=finish`,
  })
}

/** 删除生产领料 */
async function handleDelete() {
  if (!currentId.value || !detailData.value) {
    return
  }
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
    await deleteProductIssue(currentId.value)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:productissue:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 提交生产领料单 */
async function handleSubmitIssue() {
  if (!currentId.value) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认提交该领料出库单？提交后将不能修改。',
    })
  } catch {
    return
  }
  submitting.value = true
  try {
    await submitProductIssue(currentId.value)
    toast.success('提交成功')
    // 通知列表刷新
    uni.$emit('mes:wm:productissue:reload')
    await getDetail()
  } finally {
    submitting.value = false
  }
}

/** 取消生产领料单 */
async function handleCancelIssue() {
  if (!currentId.value) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认取消该领料出库单？取消后不可恢复。',
    })
  } catch {
    return
  }
  canceling.value = true
  try {
    await cancelProductIssue(currentId.value)
    toast.success('取消成功')
    // 通知列表刷新
    uni.$emit('mes:wm:productissue:reload')
    await getDetail()
  } finally {
    canceling.value = false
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
      title="MES 生产领料详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="领料单编号" :value="detailData?.code || '-'" />
        <wd-cell title="领料单名称" :value="detailData?.name || '-'" />
        <wd-cell title="生产工单" :value="detailData?.workOrderCode || '-'" />
        <wd-cell title="工作站编码" :value="detailData?.workstationCode || '-'" />
        <wd-cell title="工作站名称" :value="detailData?.workstationName || '-'" />
        <wd-cell title="客户编号" :value="detailData?.clientCode || '-'" />
        <wd-cell title="客户名称" :value="detailData?.clientName || '-'" />
        <wd-cell title="领料日期" :value="formatDateTime(detailData?.issueDate) || '-'" />
        <wd-cell title="需求时间" :value="formatDateTime(detailData?.requiredTime) || '-'" />
        <wd-cell title="单据状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_WM_PRODUCT_ISSUE_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>

      <ProductIssueLineList v-if="currentId" :issue-id="currentId" readonly />

      <view v-if="hasFooter" class="mx-24rpx mt-24rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-20rpx text-28rpx text-[#333] font-semibold">
          领料操作
        </view>
        <view class="flex flex-wrap gap-16rpx text-28rpx">
          <wd-button v-if="canUpdatePrepare" class="min-w-180rpx flex-1" type="warning" @click="handleEdit">
            编辑
          </wd-button>
          <wd-button v-if="canSubmitPrepare" class="min-w-180rpx flex-1" type="warning" :loading="submitting" @click="handleSubmitIssue">
            提交
          </wd-button>
          <wd-button v-if="canStockApproving" class="min-w-180rpx flex-1" type="success" @click="handleStock">
            执行拣货
          </wd-button>
          <wd-button v-if="canFinishApproved" class="min-w-180rpx flex-1" type="success" @click="handleFinish">
            完成
          </wd-button>
          <wd-button v-if="canDeletePrepare" class="min-w-180rpx flex-1" type="danger" :loading="deleting" @click="handleDelete">
            删除
          </wd-button>
          <wd-button v-if="canCancelActive" class="min-w-180rpx flex-1" type="danger" :loading="canceling" @click="handleCancelIssue">
            取消
          </wd-button>
        </view>
      </view>
      <view class="h-180rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="hasFooter" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="canUpdatePrepare" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="canSubmitPrepare" class="flex-1" type="warning" :loading="submitting" @click="handleSubmitIssue">
          提交
        </wd-button>
        <wd-button v-if="canStockApproving" class="flex-1" type="success" @click="handleStock">
          执行拣货
        </wd-button>
        <wd-button v-if="canFinishApproved" class="flex-1" type="success" @click="handleFinish">
          完成
        </wd-button>
      </view>
    </view>
  </view>
</template>
