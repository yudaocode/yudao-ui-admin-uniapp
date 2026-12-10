<!-- 工作记录详情页 -->
<script lang="ts" setup>
import type { MesProWorkRecordLogRespVO } from '@/api/mes/pro/workrecord'

import { onShow } from '@dcloudio/uni-app'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'

import { getWorkRecordLog } from '@/api/mes/pro/workrecord'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{
  id?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const detailData = ref<MesProWorkRecordLogRespVO>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/pro/workrecord/index')
}

/** 加载工作记录详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getWorkRecordLog(props.id as number)
  } finally {
    toast.close()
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
    <wd-navbar title="工作记录详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="编号" :value="detailData?.id ? String(detailData.id) : '-'" />
        <wd-cell title="用户" :value="detailData?.userNickname || '-'" />
        <wd-cell title="工作站编码" :value="detailData?.workstationCode || '-'" />
        <wd-cell title="工作站名称" :value="detailData?.workstationName || '-'" />
        <wd-cell title="操作类型">
          <dict-tag v-if="detailData?.type != null" :type="DICT_TYPE.MES_PRO_WORK_RECORD_TYPE" :value="detailData.type" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="操作时间" :value="formatDateTime(detailData?.createTime) || '-'" />
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
      </wd-cell-group>
    </scroll-view>
  </view>
</template>
