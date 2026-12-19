<!-- 离职详情页 -->
<script lang="ts" setup>
import type { OaResignApplyRespVO } from '@/api/oa/resign'
import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getResignApply, submitResignApply } from '@/api/oa/resign'
import { getSimpleUserList } from '@/api/system/user'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { BpmProcessInstanceStatus, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: string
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
const detailData = ref<OaResignApplyRespVO>()
const submitting = ref(false) // 提交审批状态
const userList = ref<any[]>([]) // 用户列表，用于交接人姓名回显
const handoverUserName = computed(() => {
  const user = userList.value.find(item => item.id === detailData.value?.handoverUserId)
  return user?.nickname
}) // 交接人姓名

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载离职申请详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getResignApply(id)
  } finally {
    toast.close()
  }
}

/** 编辑离职申请 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-oa/resign/form/index?id=${id}`,
  })
}

/** 提交审批 */
async function handleSubmitApply() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要提交审批吗？',
    })
  } catch {
    return
  }
  submitting.value = true
  try {
    await submitResignApply(id)
    toast.success('提交成功')
    uni.$emit('oa:resign:reload')
    delay(handleBack)
  } finally {
    submitting.value = false
  }
}

/** 查看审批进度 */
function handleViewProcess() {
  uni.navigateTo({
    url: `/pages-bpm/process-instance/detail/index?id=${detailData.value?.processInstanceId}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('oa:resign:reload', getDetail)
  getDetail()
  getSimpleUserList().then((list) => {
    userList.value = list
  })
})

/** 卸载 */
onUnload(() => {
  uni.$off('oa:resign:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container pb-160rpx">
    <!-- 导航栏 -->
    <wd-navbar
      title="离职详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="标题" :value="detailData?.title" />
        <wd-cell title="审批状态">
          <text v-if="detailData?.status === BpmProcessInstanceStatus.NOT_START" class="text-28rpx text-[#999]">未提交</text>
          <dict-tag v-else-if="detailData" :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="detailData.status" />
        </wd-cell>
        <wd-cell title="紧急程度">
          <dict-tag v-if="detailData" :type="DICT_TYPE.OA_APPLY_URGENCY" :value="detailData.urgency" />
        </wd-cell>
        <wd-cell title="工作交接人" :value="handoverUserName" />
        <wd-cell title="有未完成报销" :value="detailData?.hasPendingReimbursement ? '是' : '否'" />
        <wd-cell title="申请人" :value="detailData?.creatorName" />
        <wd-cell title="申请时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>

      <!-- 申请原因 -->
      <view class="mt-20rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-8rpx text-26rpx text-[#999]">
          申请原因
        </view>
        <view v-if="detailData?.reason" class="whitespace-pre-wrap text-28rpx text-[#333]">
          {{ detailData.reason }}
        </view>
        <view v-else class="text-28rpx text-[#999]">
          暂无原因
        </view>
      </view>

      <!-- 未完成事宜 -->
      <view v-if="detailData?.unfinishedWork" class="mt-20rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-8rpx text-26rpx text-[#999]">
          未完成事宜
        </view>
        <view class="whitespace-pre-wrap text-28rpx text-[#333]">
          {{ detailData.unfinishedWork }}
        </view>
      </view>
    </view>

    <!-- 底部操作按钮 -->
    <view v-if="detailData?.processInstanceId || detailData?.status === BpmProcessInstanceStatus.NOT_START" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <template v-if="detailData?.status === BpmProcessInstanceStatus.NOT_START">
          <wd-button
            v-if="hasAccessByCodes(['oa:resign-apply:create'])"
            class="flex-1" type="warning" @click="handleEdit"
          >
            编辑
          </wd-button>
          <wd-button
            v-if="hasAccessByCodes(['oa:resign-apply:create'])"
            class="flex-1" type="primary" :loading="submitting" @click="handleSubmitApply"
          >
            提交审批
          </wd-button>
        </template>
        <wd-button
          v-if="detailData?.processInstanceId"
          class="flex-1" type="primary" @click="handleViewProcess"
        >
          审批进度
        </wd-button>
      </view>
    </view>
  </view>
</template>
