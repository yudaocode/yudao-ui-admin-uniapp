<!-- API 访问日志详情页 -->
<script lang="ts" setup>
import type { ApiAccessLogRespVO } from '@/api/infra/api-access-log'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getApiAccessLog } from '@/api/infra/api-access-log'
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
const detailData = ref<ApiAccessLogRespVO>() // 详情数据

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/api-access-log/index')
}

/** 复制文本并提示 */
function handleCopyText(text?: string, title?: string) {
  if (!text || text === '-') {
    return
  }
  uni.setClipboardData({
    data: text,
    success: () => {
      uni.hideToast()
      toast.success(`${title || '内容'}已复制`)
    },
  })
}

/** 加载 API 访问日志详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getApiAccessLog(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 获取请求信息 */
function getRequestInfo() {
  if (detailData.value?.requestMethod && detailData.value?.requestUrl) {
    return `${detailData.value.requestMethod} ${detailData.value.requestUrl}`
  }
  return '-'
}

/** 获取请求时间范围 */
function getRequestTimeRange() {
  if (detailData.value?.beginTime && detailData.value?.endTime) {
    return `${formatDateTime(detailData.value.beginTime)} ~ ${formatDateTime(detailData.value.endTime)}`
  }
  return '-'
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="访问日志详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="日志编号" :value="detailData?.id" />
        <wd-cell title="链路追踪" :value="detailData?.traceId" />
        <wd-cell title="应用名" :value="detailData?.applicationName" />
        <wd-cell title="用户编号" :value="detailData?.userId" />
        <wd-cell title="用户类型">
          <dict-tag :type="DICT_TYPE.USER_TYPE" :value="detailData?.userType" />
        </wd-cell>
        <wd-cell title="用户 IP" :value="detailData?.userIp" />
        <wd-cell title="用户 UA" :value="detailData?.userAgent" />
        <wd-cell title="请求信息" :value="getRequestInfo()" />
        <wd-cell title="请求参数" is-link @click="handleCopyText(detailData?.requestParams, '请求参数')">
          <view class="max-w-400rpx truncate text-right">
            {{ detailData?.requestParams }}
          </view>
        </wd-cell>
        <wd-cell title="请求结果" is-link @click="handleCopyText(detailData?.responseBody, '请求结果')">
          <view class="max-w-400rpx truncate text-right">
            {{ detailData?.responseBody }}
          </view>
        </wd-cell>
        <wd-cell title="请求时间" :value="getRequestTimeRange()" />
        <wd-cell title="请求耗时" :value="detailData?.duration !== undefined ? `${detailData.duration} ms` : '-'" />
        <wd-cell title="操作结果">
          <template v-if="detailData?.resultCode === 0">
            <wd-tag type="success" variant="plain">
              正常
            </wd-tag>
          </template>
          <template v-else-if="detailData?.resultCode">
            <text>失败 | {{ detailData.resultCode }} | {{ detailData.resultMsg }}</text>
          </template>
          <template v-else>
            <text>-</text>
          </template>
        </wd-cell>
        <wd-cell title="操作模块" :value="detailData?.operateModule" />
        <wd-cell title="操作名" :value="detailData?.operateName" />
        <wd-cell title="操作类型">
          <dict-tag :type="DICT_TYPE.INFRA_OPERATE_TYPE" :value="detailData?.operateType" />
        </wd-cell>
      </wd-cell-group>
    </view>
  </view>
</template>
