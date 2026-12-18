<!-- 短信模板详情页 -->
<script lang="ts" setup>
import type { SmsTemplateRespVO } from '@/api/system/sms/template'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteSmsTemplate, getSmsTemplate } from '@/api/system/sms/template'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import SendForm from './modules/send-form.vue'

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
const detailData = ref<SmsTemplateRespVO>()
const deleting = ref(false)
const sendVisible = ref(false) // 发送测试短信弹窗显示状态

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/sms/index')
}

/** 加载短信模板详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getSmsTemplate(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑短信模板 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-system/sms/template/form/index?id=${id}`,
  })
}

/** 删除短信模板 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该短信模板吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteSmsTemplate(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('system:sms-template:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 打开发送测试短信弹窗 */
function handleSendTest() {
  sendVisible.value = true
}

/** 初始化 */
onMounted(async () => {
  uni.$on('system:sms-template:reload', getDetail)
  await getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('system:sms-template:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="短信模板详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="模板编号" :value="detailData?.id" />
        <wd-cell title="模板名称" :value="detailData?.name" />
        <wd-cell title="模板编码" :value="detailData?.code" />
        <wd-cell title="短信类型">
          <dict-tag :type="DICT_TYPE.SYSTEM_SMS_TEMPLATE_TYPE" :value="detailData?.type" />
        </wd-cell>
        <wd-cell title="开启状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="模板内容" :value="detailData?.content" />
        <wd-cell title="API 模板编号" :value="detailData?.apiTemplateId" />
        <wd-cell title="短信渠道">
          <dict-tag :type="DICT_TYPE.SYSTEM_SMS_CHANNEL_CODE" :value="detailData?.channelCode" />
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 发送测试短信弹窗 -->
    <SendForm v-model="sendVisible" :template="detailData" />

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['system:sms-template:send-sms'])"
          class="flex-1" type="primary" @click="handleSendTest"
        >
          测试
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['system:sms-template:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['system:sms-template:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
