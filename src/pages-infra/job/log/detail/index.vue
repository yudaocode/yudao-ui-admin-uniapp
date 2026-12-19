<!-- 调度日志详情页 -->
<script lang="ts" setup>
import type { JobLogRespVO } from '@/api/infra/job-log'

import { onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getJobLog } from '@/api/infra/job-log'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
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

const toast = useToast()
const detailData = ref<JobLogRespVO>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/job/index')
}

/** 加载调度日志详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getJobLog(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="调度日志详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="日志编号" :value="detailData?.id" />
        <wd-cell title="任务编号" :value="detailData?.jobId" />
        <wd-cell title="处理器名称" :value="detailData?.handlerName" />
        <wd-cell title="处理器参数" :value="detailData?.handlerParam" />
        <wd-cell title="执行索引" :value="detailData?.executeIndex" />
        <wd-cell title="执行状态">
          <dict-tag :type="DICT_TYPE.INFRA_JOB_LOG_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="开始时间" :value="formatDateTime(detailData?.beginTime)" />
        <wd-cell title="结束时间" :value="formatDateTime(detailData?.endTime)" />
        <wd-cell title="执行时长" :value="detailData?.duration != null ? `${detailData.duration} ms` : ''" />
        <wd-cell title="执行结果" :value="detailData?.result" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>
  </view>
</template>
