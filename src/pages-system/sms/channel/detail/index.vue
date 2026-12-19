<!-- 短信渠道详情页 -->
<script lang="ts" setup>
import type { SmsChannelRespVO } from '@/api/system/sms/channel'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteSmsChannel, getSmsChannel } from '@/api/system/sms/channel'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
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

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<SmsChannelRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/sms/index')
}

/** 加载短信渠道详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getSmsChannel(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑短信渠道 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-system/sms/channel/form/index?id=${id}`,
  })
}

/** 删除短信渠道 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该短信渠道吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteSmsChannel(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('system:sms-channel:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  uni.$on('system:sms-channel:reload', getDetail)
  await getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('system:sms-channel:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="短信渠道详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="渠道编号" :value="detailData?.id" />
        <wd-cell title="短信签名" :value="detailData?.signature" />
        <wd-cell title="渠道编码">
          <dict-tag :type="DICT_TYPE.SYSTEM_SMS_CHANNEL_CODE" :value="detailData?.code" />
        </wd-cell>
        <wd-cell title="启用状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="短信 API 账号" :value="detailData?.apiKey" />
        <wd-cell title="短信 API 密钥" :value="detailData?.apiSecret" />
        <wd-cell title="回调 URL" :value="detailData?.callbackUrl" />
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['system:sms-channel:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['system:sms-channel:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
