<!-- 短信日志详情页 -->
<script lang="ts" setup>
import type { SmsLogRespVO } from '@/api/system/sms/log'

import { onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSmsLog } from '@/api/system/sms/log'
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
const detailData = ref<SmsLogRespVO>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/sms/index')
}

/** 加载短信日志详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getSmsLog(id)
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
      title="短信日志详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="日志编号" :value="detailData?.id" />
        <wd-cell title="用户类型">
          <dict-tag :type="DICT_TYPE.USER_TYPE" :value="detailData?.userType" />
        </wd-cell>
        <wd-cell title="用户编号" :value="detailData?.userId" />
        <wd-cell title="手机号" :value="detailData?.mobile" />
        <wd-cell title="短信渠道">
          <dict-tag :type="DICT_TYPE.SYSTEM_SMS_CHANNEL_CODE" :value="detailData?.channelCode" />
        </wd-cell>
        <wd-cell title="模板编号" :value="detailData?.templateId" />
        <wd-cell title="模板编码" :value="detailData?.templateCode" />
        <wd-cell title="模板类型">
          <dict-tag :type="DICT_TYPE.SYSTEM_SMS_TEMPLATE_TYPE" :value="detailData?.templateType" />
        </wd-cell>
        <wd-cell title="短信内容" :value="detailData?.templateContent" />
        <wd-cell title="发送状态">
          <dict-tag :type="DICT_TYPE.SYSTEM_SMS_SEND_STATUS" :value="detailData?.sendStatus" />
        </wd-cell>
        <wd-cell title="发送时间" :value="formatDateTime(detailData?.sendTime)" />
        <wd-cell title="API 发送编码" :value="detailData?.apiSendCode" />
        <wd-cell title="API 发送消息" :value="detailData?.apiSendMsg" />
        <wd-cell title="接收状态">
          <dict-tag :type="DICT_TYPE.SYSTEM_SMS_RECEIVE_STATUS" :value="detailData?.receiveStatus" />
        </wd-cell>
        <wd-cell title="接收时间" :value="formatDateTime(detailData?.receiveTime)" />
        <wd-cell title="API 接收编码" :value="detailData?.apiReceiveCode" />
        <wd-cell title="API 接收消息" :value="detailData?.apiReceiveMsg" />
        <wd-cell title="API 请求 ID" :value="detailData?.apiRequestId" />
        <wd-cell title="API 序列号" :value="detailData?.apiSerialNo" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>
  </view>
</template>
