<!-- 绩效详情页 -->
<script lang="ts" setup>
import type {
  HrmPerformanceProcessRecordRespVO,
  PortalPerformanceAssessment,
} from '@/api/hrm/portal/performance/assessment'

import { parseId } from '@/utils/id'

import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  confirmPortalPerformanceAssessmentResult,
  getPortalPerformanceAssessment,
  getPortalPerformanceAssessmentProcessRecordList,
} from '@/api/hrm/portal/performance/assessment'
import { useAccess } from '@/hooks/useAccess'
import { checkHrmPortalAccess, formatHrmDate, isCompletionRateQuota } from '@/pages-hrm/utils'
import { navigateBackPlus } from '@/utils'
import {
  DICT_TYPE,
  HrmPerformanceAppealStatus,
  HrmPerformanceConfirmationResult,
  HrmPerformanceStageType,
} from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getFileNameFromUrl, openAttachment } from '@/utils/download'
import { formatDecimal } from '@/utils/number'

const props = defineProps<{
  id?: number | string
  stageId?: number | string
  actionable?: string | boolean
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
const accessible = ref(false) // 是否可访问
const loading = ref(false)
const tabIndex = ref(0) // 当前页签
const detailData = ref<PortalPerformanceAssessment>({}) // 考核详情
const recordList = ref<HrmPerformanceProcessRecordRespVO[]>([]) // 流程记录
const canAction = computed(() => {
  const actionable = props.actionable === true || props.actionable === '1' || props.actionable === 'true'
  return actionable && hasAccessByCodes(['hrm:portal:performance:action'])
}) // 可处理绩效任务（待处理入口）

const targetConfirmResultText = computed(() => {
  if (detailData.value.targetConfirmationResult === HrmPerformanceConfirmationResult.PASS) {
    return '已通过'
  }
  if (detailData.value.targetConfirmationResult === HrmPerformanceConfirmationResult.REJECT) {
    return '已退回'
  }
  return ''
})

const handleStageId = computed(() => {
  return props.stageId
    ? parseId(props.stageId) as number
    : (detailData.value.currentStage?.id || detailData.value.currentReviewStage?.id)
}) // 当前处理阶段编号

const canFillQuota = computed(() => {
  return canAction.value
    && detailData.value.stageType === HrmPerformanceStageType.FILL_QUOTA
    && !!detailData.value.id
}) // 可制定指标

const canTargetConfirm = computed(() => {
  return canAction.value
    && (detailData.value.canConfirmTarget
      || detailData.value.currentStage?.canHandle
      || detailData.value.stageType === HrmPerformanceStageType.TARGET_CONFIRM)
    && !!detailData.value.id
    && !!handleStageId.value
    && detailData.value.stageType === HrmPerformanceStageType.TARGET_CONFIRM
}) // 可确认目标

const canReview = computed(() => {
  const reviewStage = detailData.value.currentReviewStage
  return canAction.value
    && !!detailData.value.id
    && !!reviewStage?.id
    && (reviewStage.canScore
      || detailData.value.stageType === HrmPerformanceStageType.OTHER_SCORE
      || detailData.value.stageType === HrmPerformanceStageType.SELF_SCORE)
    && (detailData.value.stageType === HrmPerformanceStageType.OTHER_SCORE
      || detailData.value.stageType === HrmPerformanceStageType.SELF_SCORE)
}) // 可评分

const canResultAudit = computed(() => {
  return canAction.value
    && detailData.value.stageType === HrmPerformanceStageType.RESULT_AUDIT
    && !!detailData.value.id
    && !!handleStageId.value
    && (detailData.value.currentStage?.canHandle !== false)
}) // 可审核结果

const canConfirmResult = computed(() => {
  return canAction.value
    && detailData.value.stageType === HrmPerformanceStageType.RESULT_CONFIRM
    && !!detailData.value.id
}) // 可确认结果

const canAppeal = computed(() => {
  return canAction.value
    && detailData.value.stageType === HrmPerformanceStageType.RESULT_CONFIRM
    && detailData.value.appealStatus !== HrmPerformanceAppealStatus.PENDING
    && !!detailData.value.id
}) // 可提交申诉

const canAppealHandle = computed(() => {
  return canAction.value
    && detailData.value.stageType === HrmPerformanceStageType.APPEAL_CONFIRM
    && !!detailData.value.id
    && !!handleStageId.value
    && (detailData.value.currentStage?.canHandle !== false)
}) // 可处理申诉

const showFooter = computed(() => {
  return canFillQuota.value
    || canTargetConfirm.value
    || canReview.value
    || canResultAudit.value
    || canConfirmResult.value
    || canAppeal.value
    || canAppealHandle.value
}) // 是否展示底部操作

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  loading.value = true
  try {
    const stageId = props.stageId ? parseId(props.stageId) : undefined
    const [assessmentData, records] = await Promise.all([
      getPortalPerformanceAssessment(props.id as number, stageId),
      getPortalPerformanceAssessmentProcessRecordList(props.id as number, stageId),
    ])
    detailData.value = assessmentData
    recordList.value = records
  } finally {
    loading.value = false
  }
}

/** 制定指标 */
function handleQuota() {
  if (!detailData.value.id) {
    return
  }
  uni.navigateTo({ url: `/pages-hrm/portal/performance/assessment/quota/index?id=${detailData.value.id}` })
}

/** 确认绩效结果 */
async function handleConfirmResult() {
  if (!detailData.value.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认当前绩效结果？确认后将进入后续流程。',
    })
    await confirmPortalPerformanceAssessmentResult({
      assessmentId: detailData.value.id,
      pass: 1,
      comment: '结果确认',
    })
    toast.success('绩效结果已确认')
    await getDetail()
  } catch {}
}

/** 提交申诉 */
function handleAppeal() {
  if (!detailData.value.id) {
    return
  }
  uni.navigateTo({ url: `/pages-hrm/portal/performance/assessment/appeal/index?id=${detailData.value.id}` })
}

/** 目标确认 */
function handleTargetConfirm() {
  if (!detailData.value.id || !handleStageId.value) {
    return
  }
  uni.navigateTo({
    url: `/pages-hrm/portal/performance/assessment/target-confirm/index?id=${detailData.value.id}&stageId=${handleStageId.value}`,
  })
}

/** 去评分 */
function handleReview() {
  const stageId = detailData.value.currentReviewStage?.id || handleStageId.value
  if (!detailData.value.id || !stageId) {
    return
  }
  uni.navigateTo({
    url: `/pages-hrm/portal/performance/assessment/review/index?id=${detailData.value.id}&stageId=${stageId}`,
  })
}

/** 结果审核 */
function handleResultAudit() {
  if (!detailData.value.id || !handleStageId.value) {
    return
  }
  uni.navigateTo({
    url: `/pages-hrm/portal/performance/assessment/handle/index?id=${detailData.value.id}&stageId=${handleStageId.value}&mode=result-audit`,
  })
}

/** 申诉处理 */
function handleAppealHandle() {
  if (!detailData.value.id || !handleStageId.value) {
    return
  }
  uni.navigateTo({
    url: `/pages-hrm/portal/performance/assessment/handle/index?id=${detailData.value.id}&stageId=${handleStageId.value}&mode=appeal`,
  })
}

/** 初始化 / 返回刷新 */
onShow(async () => {
  accessible.value = await checkHrmPortalAccess()
  if (!accessible.value) {
    return
  }
  await getDetail()
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="绩效详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <template v-if="accessible">
      <view v-if="loading && !detailData.id" class="py-64rpx text-center text-26rpx text-[#999]">
        <wd-loading size="32rpx" />
        <view class="mt-12rpx">
          正在加载绩效详情
        </view>
      </view>

      <template v-else>
        <!-- 头部摘要 -->
        <view class="bg-white px-24rpx py-24rpx">
          <view class="mb-12rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-36rpx text-[#333] font-semibold">
              {{ detailData.name }}
            </view>
            <dict-tag
              v-if="detailData.stageType != null"
              :type="DICT_TYPE.HRM_PERFORMANCE_STAGE_STATUS"
              :value="detailData.stageType"
            />
          </view>
          <view class="grid grid-cols-2 mt-16rpx gap-16rpx">
            <view class="rounded-8rpx bg-[#e6f4ff] px-16rpx py-16rpx">
              <view class="text-24rpx text-[#999]">
                绩效得分
              </view>
              <view class="mt-8rpx text-32rpx text-[#1677ff] font-semibold">
                {{ formatDecimal(detailData.score) }}
              </view>
            </view>
            <view class="rounded-8rpx bg-[#f6ffed] px-16rpx py-16rpx">
              <view class="text-24rpx text-[#999]">
                考核结果
              </view>
              <view class="mt-8rpx text-28rpx text-[#52c41a] font-semibold">
                {{ detailData.resultLevel }}
                <text v-if="detailData.coefficient != null" class="text-22rpx font-normal">
                  （系数 {{ detailData.coefficient }}）
                </text>
              </view>
            </view>
          </view>
        </view>

        <!-- 分类 -->
        <view class="mt-16rpx bg-white">
          <wd-tabs v-model="tabIndex" slidable="always">
            <wd-tab title="绩效详情" />
            <wd-tab title="流程记录" />
          </wd-tabs>
        </view>

        <scroll-view scroll-y class="min-h-0 flex-1" :class="showFooter ? 'pb-160rpx' : ''">
          <!-- 绩效详情 -->
          <view v-if="tabIndex === 0" class="pb-48rpx">
            <wd-cell-group border>
              <wd-cell title="开始日期" :value="formatHrmDate(detailData.startTime)" />
              <wd-cell title="结束日期" :value="formatHrmDate(detailData.endTime)" />
              <wd-cell title="归档时间" :value="formatDateTime(detailData.archiveTime)" />
              <wd-cell title="指标确认人" :value="detailData.targetConfirmationEmployeeName" />
              <wd-cell title="指标确认结果" :value="targetConfirmResultText" />
              <wd-cell title="自评说明" :value="detailData.selfComment" />
              <wd-cell title="评分说明" :value="detailData.reviewerComment" />
              <wd-cell title="结果说明" :value="detailData.resultComment" />
              <wd-cell title="结果确认时间" :value="formatDateTime(detailData.resultConfirmationTime)" />
              <wd-cell title="指标确认意见" :value="detailData.targetConfirmationComment" />
              <wd-cell title="申诉状态">
                <dict-tag
                  :type="DICT_TYPE.HRM_PERFORMANCE_APPEAL_STATUS"
                  :value="detailData.appealStatus"
                />
              </wd-cell>
              <wd-cell title="申诉提交时间" :value="formatDateTime(detailData.appealSubmitTime)" />
              <wd-cell title="申诉完成时间" :value="formatDateTime(detailData.appealTime)" />
              <wd-cell title="申诉原因" :value="detailData.appealReason" />
              <wd-cell title="申诉审批意见" :value="detailData.appealComment" />
            </wd-cell-group>

            <view v-if="detailData.appealFileUrls?.length" class="mx-24rpx mt-24rpx">
              <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
                申诉附件
              </view>
              <view
                v-for="url in detailData.appealFileUrls"
                :key="url"
                class="mb-12rpx text-28rpx text-[#1677ff]"
                @click="openAttachment(url)"
              >
                {{ getFileNameFromUrl(url) }}
              </view>
            </view>

            <view v-if="detailData.quotas?.length" class="mx-24rpx mt-24rpx">
              <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
                绩效指标
              </view>
              <view
                v-for="quota in detailData.quotas"
                :key="quota.id || `${quota.dimensionId}-${quota.name}`"
                class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
              >
                <view class="mb-8rpx text-28rpx text-[#333] font-semibold">
                  {{ quota.dimensionName }} / {{ quota.name }}
                </view>
                <view class="mb-8rpx text-26rpx text-[#666]">
                  标准：{{ quota.standard }}
                </view>
                <view class="mb-8rpx text-26rpx text-[#666]">
                  评分方式：{{ isCompletionRateQuota(quota.scoreType) ? '完成率' : '直接输入' }}
                </view>
                <view class="mb-8rpx text-26rpx text-[#666]">
                  目标值：{{ quota.targetValue }} · 实际值：{{ quota.actualValue }}
                </view>
                <view class="text-26rpx text-[#666]">
                  权重：{{ quota.weight || 0 }}% · 最终得分：{{ formatDecimal(quota.finalScore) }}
                </view>
              </view>
            </view>

            <view v-if="detailData.reviewStages?.length" class="mx-24rpx mt-24rpx">
              <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
                评分流程
              </view>
              <view
                v-for="stage in detailData.reviewStages"
                :key="stage.id"
                class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
              >
                <view class="mb-8rpx text-28rpx text-[#333] font-semibold">
                  {{ stage.name }}
                </view>
                <view class="mb-8rpx text-26rpx text-[#666]">
                  评分人：{{ stage.handlerName }} · 权重：{{ stage.weight || 0 }}%
                </view>
                <view class="mb-8rpx text-26rpx text-[#666]">
                  阶段得分：{{ formatDecimal(stage.score) }}
                </view>
                <view class="text-26rpx text-[#666]">
                  评语：{{ stage.comment }}
                </view>
              </view>
            </view>
          </view>

          <!-- 流程记录 -->
          <view v-else class="p-24rpx pb-48rpx">
            <view
              v-for="(record, index) in recordList"
              :key="index"
              class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
            >
              <view class="mb-8rpx flex items-center justify-between gap-16rpx">
                <text class="min-w-0 flex-1 text-28rpx text-[#333] font-semibold">{{ record.title }}</text>
                <text class="shrink-0 text-24rpx text-[#999]">{{ formatDateTime(record.operateTime) }}</text>
              </view>
              <view class="mb-8rpx text-26rpx text-[#666]">
                操作人：{{ record.operatorName }}
              </view>
              <view class="whitespace-pre-wrap break-words text-26rpx text-[#666]">
                {{ record.content }}
              </view>
            </view>
            <view v-if="!recordList.length" class="py-80rpx text-center text-28rpx text-[#999]">
              暂无流程记录
            </view>
          </view>
        </scroll-view>

        <!-- 底部操作：当前阶段可处理入口 -->
        <view v-if="showFooter" class="yd-detail-footer">
          <view class="yd-detail-footer-actions">
            <wd-button
              v-if="canFillQuota"
              class="flex-1"
              type="primary"
              @click="handleQuota"
            >
              制定指标
            </wd-button>
            <wd-button
              v-if="canTargetConfirm"
              class="flex-1"
              type="primary"
              @click="handleTargetConfirm"
            >
              去确认
            </wd-button>
            <wd-button
              v-if="canReview"
              class="flex-1"
              type="primary"
              @click="handleReview"
            >
              去评分
            </wd-button>
            <wd-button
              v-if="canResultAudit"
              class="flex-1"
              type="primary"
              @click="handleResultAudit"
            >
              去审核
            </wd-button>
            <wd-button
              v-if="canConfirmResult"
              class="flex-1"
              type="success"
              @click="handleConfirmResult"
            >
              确认结果
            </wd-button>
            <wd-button
              v-if="canAppeal"
              class="flex-1"
              type="warning"
              @click="handleAppeal"
            >
              提交申诉
            </wd-button>
            <wd-button
              v-if="canAppealHandle"
              class="flex-1"
              type="primary"
              @click="handleAppealHandle"
            >
              去确认
            </wd-button>
          </view>
        </view>
      </template>
    </template>
  </view>
</template>
