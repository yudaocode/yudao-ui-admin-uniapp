<!-- 操作日志详情页 -->
<script lang="ts" setup>
import type { OperateLogRespVO } from '@/api/system/operate-log'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getOperateLog } from '@/api/system/operate-log'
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
const detailData = ref<OperateLogRespVO>() // 详情数据

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/operate-log/index')
}

/** 加载操作日志详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getOperateLog(id)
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
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="操作日志详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="日志编号" :value="detailData?.id" />
        <wd-cell v-if="detailData?.traceId" title="链路追踪" :value="detailData.traceId" />
        <wd-cell title="操作人编号" :value="detailData?.userId" />
        <wd-cell title="操作人类型">
          <dict-tag :type="DICT_TYPE.USER_TYPE" :value="detailData?.userType" />
        </wd-cell>
        <wd-cell title="操作人名字" :value="detailData?.userName" />
        <wd-cell title="操作人 IP" :value="detailData?.userIp" />
        <wd-cell title="操作人 UA" :value="detailData?.userAgent" />
        <wd-cell title="操作模块" :value="detailData?.type" />
        <wd-cell title="操作名" :value="detailData?.subType" />
        <wd-cell title="操作内容" :value="detailData?.action" />
        <wd-cell v-if="detailData?.extra" title="操作拓展参数" :value="detailData.extra" />
        <wd-cell title="请求 URL">
          <template #value>
            <text v-if="detailData?.requestMethod && detailData?.requestUrl">
              {{ detailData.requestMethod }} {{ detailData.requestUrl }}
            </text>
            <text v-else>-</text>
          </template>
        </wd-cell>
        <wd-cell title="操作时间" :value="formatDateTime(detailData?.createTime)" />
        <wd-cell title="业务编号" :value="detailData?.bizId" />
      </wd-cell-group>
    </view>
  </view>
</template>
