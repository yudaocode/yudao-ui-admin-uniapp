<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="请假记录详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="员工" :value="detailData.employeeName || '-'" />
        <wd-cell title="工号" :value="detailData.jobNumber || '-'" />
        <wd-cell title="部门" :value="detailData.deptName || '-'" />
        <wd-cell title="岗位" :value="detailData.postName || '-'" />
        <wd-cell title="请假类型">
          <dict-tag
            v-if="detailData.type"
            :type="DICT_TYPE.HRM_ATTENDANCE_LEAVE_TYPE"
            :value="detailData.type"
          />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="开始时间" :value="formatDateTime(detailData.startTime) || '-'" />
        <wd-cell title="结束时间" :value="formatDateTime(detailData.endTime) || '-'" />
        <wd-cell title="请假天数" :value="detailData.day != null ? `${detailData.day} 天` : '-'" />
        <wd-cell title="请假事由" :value="detailData.reason || '-'" />
        <wd-cell title="备注" :value="detailData.remark || '-'" />
        <wd-cell title="审批状态">
          <dict-tag
            v-if="detailData.approvalStatus != null"
            :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
            :value="detailData.approvalStatus"
          />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="审批时间" :value="formatDateTime(detailData.approvalTime) || '-'" />
        <wd-cell title="审批意见" :value="detailData.approvalReason || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime) || '-'" />
      </wd-cell-group>
    </view>

    <!-- 底部操作：跳转 BPM 审批进度 -->
    <view v-if="detailData.processInstanceId" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="primary" @click="handleViewProcess">
          审批进度
        </wd-button>
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { AttendanceLeave } from '@/api/hrm/attendance/leave'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'
import { getAttendanceLeave } from '@/api/hrm/attendance/leave'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const detailData = ref<AttendanceLeave>({ // 详情数据
  type: '',
  day: 0,
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-hrm/attendance/leave/index')
}

/** 加载请假记录详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  detailData.value = await getAttendanceLeave(props.id)
}

/** 查看审批进度 */
function handleViewProcess() {
  const processInstanceId = detailData.value.processInstanceId
  if (!processInstanceId) {
    toast.show('暂无审批流程')
    return
  }
  uni.navigateTo({
    url: `/pages-bpm/processInstance/detail/index?id=${processInstanceId}`,
  })
}

/** 初始化 */
onMounted(() => {
  getDetail()
})
</script>
