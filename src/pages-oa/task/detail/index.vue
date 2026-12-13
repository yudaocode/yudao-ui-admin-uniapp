<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="任务详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="任务标题" :value="detailData?.title ?? '-'" />
        <wd-cell title="任务类型">
          <dict-tag v-if="detailData" :type="DICT_TYPE.OA_TASK_TYPE" :value="detailData.type" />
        </wd-cell>
        <wd-cell title="总体状态">
          <dict-tag v-if="detailData" :type="DICT_TYPE.OA_TASK_STATUS" :value="detailData.status" />
        </wd-cell>
        <wd-cell title="任务进度">
          <wd-progress v-if="detailData" class="pt-12rpx" :percentage="getTaskStatusProgress(detailData.status)" />
        </wd-cell>
        <wd-cell title="是否置顶" :value="detailData?.top ? '是' : '否'" />
        <wd-cell title="是否取消" :value="detailData?.canceled ? '是' : '否'" />
        <wd-cell title="发布人" :value="detailData?.publisherUserName || '-'" />
        <wd-cell title="发布部门" :value="detailData?.publisherDeptName || '-'" />
        <wd-cell title="发布时间" :value="formatDateTime(detailData?.publishTime) || '-'" />
        <wd-cell title="开始时间" :value="formatDateTime(detailData?.startTime) || '-'" />
        <wd-cell title="结束时间" :value="formatDateTime(detailData?.endTime) || '-'" />
        <wd-cell v-if="detailData?.comment" title="任务评价" :value="detailData.comment" />
      </wd-cell-group>

      <!-- 任务描述 -->
      <view class="mt-20rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-8rpx text-26rpx text-[#999]">
          任务描述
        </view>
        <view v-if="detailData?.description" class="whitespace-pre-wrap text-28rpx text-[#333]">
          {{ detailData.description }}
        </view>
        <view v-else class="text-28rpx text-[#999]">
          暂无描述
        </view>
      </view>

      <!-- 接收人列表 -->
      <view class="mt-20rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-16rpx text-26rpx text-[#999]">
          接收人（{{ detailData?.receivers?.length ?? 0 }}）
        </view>
        <view v-if="detailData?.receivers?.length">
          <view
            v-for="receiver in detailData.receivers"
            :key="receiver.id"
            class="flex items-center justify-between border-0 border-b border-[#f5f5f5] border-solid py-16rpx last:border-b-0"
          >
            <text class="line-clamp-1 min-w-0 flex-1 text-28rpx text-[#333]">
              {{ receiver.userName }}<text v-if="receiver.deptName" class="ml-8rpx text-24rpx text-[#999]">{{ receiver.deptName }}</text>
            </text>
            <dict-tag :type="DICT_TYPE.OA_TASK_STATUS" :value="receiver.status" />
          </view>
        </view>
        <view v-else class="text-28rpx text-[#999]">
          暂无接收人
        </view>
      </view>

      <!-- 反馈日志列表 -->
      <view v-if="detailData?.logs?.length" class="mt-20rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-16rpx text-26rpx text-[#999]">
          反馈日志（{{ detailData.logs.length }}）
        </view>
        <view
          v-for="log in detailData.logs"
          :key="log.id"
          class="border-0 border-b border-[#f5f5f5] border-solid py-16rpx last:border-b-0"
        >
          <view class="mb-8rpx flex items-center justify-between gap-12rpx">
            <text class="text-28rpx text-[#333]">{{ log.userName }}</text>
            <dict-tag :type="DICT_TYPE.OA_TASK_STATUS" :value="log.status" />
          </view>
          <view v-if="log.content" class="mb-8rpx whitespace-pre-wrap text-26rpx text-[#666]">
            {{ log.content }}
          </view>
          <view class="text-24rpx text-[#999]">
            {{ formatDateTime(log.createTime) }}
          </view>
        </view>
      </view>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <!-- 发布人视角 -->
      <view v-if="isPublisher" class="yd-detail-footer-actions">
        <wd-button
          v-if="canFeedback"
          class="flex-1" type="primary" @click="handleOpenFeedback"
        >
          反馈
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['oa:task:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['oa:task:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
      <!-- 接收人视角 -->
      <view v-else class="yd-detail-footer-actions">
        <wd-button
          v-if="canFeedback"
          class="flex-1" type="primary" @click="handleOpenFeedback"
        >
          反馈
        </wd-button>
        <wd-button
          v-if="detailData?.canceled"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>

    <FeedbackForm
      ref="feedbackFormRef"
      v-model:visible="feedbackVisible"
      v-model:status="feedbackStatus"
      :task-id="parseId(props.id) as number"
      :publisher="isPublisher"
      :options="feedbackStatusOptions"
      @success="handleFeedbackSuccess"
    />
  </view>
</template>

<script lang="ts" setup>
import { parseId } from '@/utils/id'

import type { Task } from '@/api/oa/task'
import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { deleteReceivedTask, deleteTask, getTask } from '@/api/oa/task'
import { useAccess } from '@/hooks/useAccess'
import { getDictLabel } from '@/hooks/useDict'
import { useUserStore } from '@/store/user'
import { delay, navigateBackPlus } from '@/utils'
import FeedbackForm from '../components/feedback-form.vue'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { OA_TASK_STATUS } from '../../utils/constants'
import { getTaskStatusProgress } from '../../utils/format'

const props = defineProps<{
  id?: string
  scene?: string // 入口场景：received 我接收的、published 我发布的
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const userStore = useUserStore()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<Task>() // 详情数据
const deleting = ref(false) // 删除状态
const feedbackVisible = ref(false) // 反馈弹窗显示状态
const feedbackStatus = ref<number>() // 反馈状态
const feedbackFormRef = ref<InstanceType<typeof FeedbackForm>>() // 反馈表单引用
const isPublisher = computed(() => { // 发布人视角：优先按入口场景判断，未传场景时回退到发布人身份
  if (props.scene) {
    return props.scene === 'published'
  }
  return detailData.value?.publisherUserId === userStore.userInfo.userId
})
const canFeedback = computed(() => { // 可反馈：未取消；接收人需在提交前，发布人不受限
  if (!detailData.value || detailData.value.canceled) {
    return false
  }
  return isPublisher.value
    || (detailData.value.receiverStatus != null && detailData.value.receiverStatus < OA_TASK_STATUS.SUBMITTED)
})
const feedbackStatusOptions = computed(() => { // 反馈状态选项：接收人最多到已提交，发布人可到已完成
  const values = isPublisher.value
    ? Object.values(OA_TASK_STATUS)
    : Object.values(OA_TASK_STATUS).filter(value => value <= OA_TASK_STATUS.SUBMITTED)
  return values.map(value => ({ label: getDictLabel(DICT_TYPE.OA_TASK_STATUS, value), value }))
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载任务详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getTask(props.id as unknown as number)
  } finally {
    toast.close()
  }
}

/** 编辑任务 */
function handleEdit() {
  uni.navigateTo({
    url: `/pages-oa/task/form/index?id=${props.id}`,
  })
}

/** 删除任务：发布人删除任务，接收人仅删除自己的接收关系 */
async function handleDelete() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: isPublisher.value ? '确定要删除该任务吗？' : '确定要删除该任务的接收记录吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    if (isPublisher.value) {
      await deleteTask(props.id as unknown as number)
    } else {
      await deleteReceivedTask(props.id as unknown as number)
    }
    toast.success('删除成功')
    uni.$emit('oa:task:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 打开反馈弹窗 */
function handleOpenFeedback() {
  feedbackStatus.value = isPublisher.value ? detailData.value?.status : detailData.value?.receiverStatus
  feedbackFormRef.value?.resetContent()
  feedbackVisible.value = true
}

/** 反馈成功后刷新详情 */
function handleFeedbackSuccess() {
  uni.$emit('oa:task:reload')
}

/** 初始化 */
onMounted(() => {
  uni.$on('oa:task:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('oa:task:reload', getDetail)
})
</script>
