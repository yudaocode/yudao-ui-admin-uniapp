<!-- API 错误日志详情页 -->
<script lang="ts" setup>
import type { ApiErrorLogRespVO } from '@/api/infra/api-error-log'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getApiErrorLog, updateApiErrorLogStatus } from '@/api/infra/api-error-log'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE, InfraApiErrorLogProcessStatusEnum } from '@/utils/constants'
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
const toast = useToast()
const dialog = useDialog()
const detailData = ref<ApiErrorLogRespVO>() // 详情数据
const processing = ref(false) // 处理中

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/api-error-log/index')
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

/** 加载 API 错误日志详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getApiErrorLog(id)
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

/** 获取异常消息（优先根因消息） */
function getExceptionMessage() {
  return detailData.value?.exceptionRootCauseMessage || detailData.value?.exceptionMessage || '-'
}

/** 获取异常位置（类名:文件名:行号 方法名） */
function getExceptionLocation() {
  const data = detailData.value
  if (!data?.exceptionClassName) {
    return '-'
  }
  return `${data.exceptionClassName}:${data.exceptionFileName}:${data.exceptionLineNumber}(${data.exceptionMethodName})`
}

/** 处理 API 错误日志 */
async function handleProcess(processStatus: number) {
  const id = parseId(props.id)
  if (!id) return
  const statusText = processStatus === InfraApiErrorLogProcessStatusEnum.DONE ? '已处理' : '已忽略'
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定标记为${statusText}吗？`,
    })
  } catch {
    return
  }

  processing.value = true
  try {
    // 发起处理
    await updateApiErrorLogStatus(id, processStatus)
    detailData.value = await getApiErrorLog(id)
    toast.success('操作成功')
    uni.$emit('infra:api-error-log:reload')
  } finally {
    processing.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="错误日志详情"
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
        <wd-cell title="异常时间" :value="formatDateTime(detailData?.exceptionTime)" />
        <wd-cell title="异常名" :value="detailData?.exceptionName" />
        <wd-cell title="异常消息" is-link @click="handleCopyText(getExceptionMessage(), '异常消息')">
          <view class="max-w-400rpx truncate text-right">
            {{ getExceptionMessage() }}
          </view>
        </wd-cell>
        <wd-cell title="异常位置" is-link @click="handleCopyText(getExceptionLocation(), '异常位置')">
          <view class="max-w-400rpx truncate text-right">
            {{ getExceptionLocation() }}
          </view>
        </wd-cell>
        <wd-cell title="处理状态">
          <dict-tag :type="DICT_TYPE.INFRA_API_ERROR_LOG_PROCESS_STATUS" :value="detailData?.processStatus" />
        </wd-cell>
        <wd-cell v-if="detailData?.processUserId" title="处理人" :value="detailData.processUserId" />
        <wd-cell v-if="detailData?.processTime" title="处理时间" :value="formatDateTime(detailData.processTime)" />
      </wd-cell-group>

      <!-- 异常堆栈 -->
      <view v-if="detailData?.exceptionStackTrace" class="mt-24rpx">
        <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
          异常堆栈
        </view>
        <view class="rounded-12rpx bg-white p-24rpx shadow-sm">
          <scroll-view scroll-y class="max-h-600rpx">
            <text class="whitespace-pre-wrap break-all text-24rpx text-[#666] leading-relaxed">{{ detailData.exceptionStackTrace }}</text>
          </scroll-view>
        </view>
      </view>
    </view>

    <!-- 底部操作 -->
    <view
      v-if="detailData?.processStatus === InfraApiErrorLogProcessStatusEnum.INIT && hasAccessByCodes(['infra:api-error-log:update-status'])"
      class="yd-detail-footer"
    >
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="success" :loading="processing" @click="handleProcess(InfraApiErrorLogProcessStatusEnum.DONE)">
          已处理
        </wd-button>
        <wd-button class="flex-1" type="warning" :loading="processing" @click="handleProcess(InfraApiErrorLogProcessStatusEnum.IGNORE)">
          已忽略
        </wd-button>
      </view>
    </view>
  </view>
</template>
