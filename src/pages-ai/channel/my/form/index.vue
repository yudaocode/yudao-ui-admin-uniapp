<!-- 消息渠道新增和编辑表单：凭证配置随渠道类型切换 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiChannelSaveReqVO } from '@/api/ai/channel'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createChannelMy, getChannelMy, updateChannelMy } from '@/api/ai/channel'
import { delay, navigateBackPlus } from '@/utils'
import { AiChannelTypeEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { isEmail } from '@/utils/validator'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const RECEIVER_MAX_COUNT = 20 // 收件人数量上限
const WEBHOOK_PLACEHOLDERS: Record<number, string> = {
  [AiChannelTypeEnum.FEISHU]: '例如 https://open.feishu.cn/open-apis/bot/v2/hook/xxxx',
  [AiChannelTypeEnum.DING_TALK]: '例如 https://oapi.dingtalk.com/robot/send?access_token=xxxx',
  [AiChannelTypeEnum.WE_COM]: '例如 https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxx',
} // Webhook 地址的输入提示

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}消息渠道`)
const formLoading = ref(false)
const formData = ref<AiChannelSaveReqVO>({
  id: undefined,
  name: '',
  type: undefined,
  config: {},
  status: CommonStatusEnum.ENABLE,
  remark: undefined,
})
const isMail = computed(() => formData.value.type === AiChannelTypeEnum.MAIL) // 是否邮件渠道
const isWebhook = computed(() => !!formData.value.type && !isMail.value) // 是否群机器人 Webhook 渠道
const isSecretSupported = computed(() => formData.value.type === AiChannelTypeEnum.FEISHU
  || formData.value.type === AiChannelTypeEnum.DING_TALK) // 是否支持加签密钥：企业微信群机器人没有加签
const webhookPlaceholder = computed(() => WEBHOOK_PLACEHOLDERS[formData.value.type!] || '请输入群机器人的 Webhook 地址')
const receiverInput = ref('') // 待添加的收件人邮箱
const formSchema = createFormSchema({
  'name': [{ required: true, message: '渠道名称不能为空' }],
  'type': [{ required: true, message: '渠道类型不能为空' }],
  'config.webhookUrl': [
    { required: () => isWebhook.value, message: 'Webhook 地址不能为空' },
    { pattern: /^https?:\/\/\S+$/i, message: 'Webhook 地址只支持 http / https' },
  ],
  'config.host': [{ required: () => isMail.value, message: 'SMTP 主机不能为空' }],
  'config.port': [{ required: () => isMail.value, message: 'SMTP 端口不能为空' }],
  'config.username': [{ required: () => isMail.value, message: 'SMTP 账号不能为空' }],
  'config.password': [{ required: () => isMail.value, message: 'SMTP 密码不能为空' }],
  'config.from': [{ type: 'email', message: '发件人邮箱格式不正确' }],
  'config.receivers': [{ required: () => isMail.value, message: '收件人邮箱不能为空' }],
  'status': [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/channel/my/index')
}

/** 加载详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  formLoading.value = true
  try {
    const data = await getChannelMy(id)
    // 已删除或不属于自己的渠道，接口返回空
    if (!data) {
      toast.warning('消息渠道不存在或已被删除')
      return delay(handleBack)
    }
    formData.value = { ...data, config: { ...data.config } }
  } catch (error) {
    handleBack()
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 切换渠道类型：清空凭证配置；邮件默认 465 端口并开启 SSL */
function handleTypeChange(value?: number) {
  formData.value.type = value
  formData.value.config = value === AiChannelTypeEnum.MAIL ? { port: 465, sslEnable: true, receivers: [] } : {}
  receiverInput.value = ''
  formRef.value?.reset()
}

/** 添加收件人：支持一次粘贴多个，以逗号、分号、空白分隔 */
function handleReceiverAdd() {
  const values = receiverInput.value.split(/[\s,;，；]+/).map(item => item.trim()).filter(Boolean)
  if (values.length === 0) {
    return
  }
  const invalid = values.find(item => !isEmail(item))
  if (invalid) {
    toast.warning(`收件人邮箱格式不正确：${invalid}`)
    return
  }
  const receivers = Array.from(new Set([...(formData.value.config.receivers || []), ...values]))
  if (receivers.length > RECEIVER_MAX_COUNT) {
    toast.warning(`收件人最多 ${RECEIVER_MAX_COUNT} 个`)
    return
  }
  formData.value.config.receivers = receivers
  receiverInput.value = ''
}

/** 移除收件人 */
function handleReceiverRemove(receiver: string) {
  formData.value.config.receivers = (formData.value.config.receivers || []).filter(item => item !== receiver)
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    if (formData.value.id) {
      await updateChannelMy(formData.value)
      toast.success('修改成功')
    } else {
      await createChannelMy(formData.value)
      toast.success('新增成功')
    }
    uni.$emit('ai:channel:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container pb-200rpx">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单区域 -->
    <wd-form ref="formRef" :model="formData" :schema="formSchema">
      <wd-cell-group border>
        <wd-form-item title="渠道名称" title-width="220rpx" prop="name">
          <wd-input v-model="formData.name" :maxlength="100" clearable placeholder="请输入渠道名称" />
        </wd-form-item>
        <!-- 渠道类型创建后不能修改 -->
        <yd-form-picker
          v-if="!props.id"
          :model-value="formData.type"
          label="渠道类型"
          label-width="220rpx"
          prop="type"
          :dict-type="DICT_TYPE.AI_CHANNEL_TYPE"
          placeholder="请选择渠道类型"
          @confirm="handleTypeChange"
        />
        <wd-form-item v-else title="渠道类型" title-width="220rpx" prop="type">
          <dict-tag :type="DICT_TYPE.AI_CHANNEL_TYPE" :value="formData.type" />
        </wd-form-item>

        <!-- 凭证配置：飞书、钉钉、企业微信 -->
        <template v-if="isWebhook">
          <wd-form-item title="Webhook 地址" title-width="220rpx" prop="config.webhookUrl">
            <wd-textarea v-model="formData.config.webhookUrl" :maxlength="1024" auto-height :placeholder="webhookPlaceholder" />
          </wd-form-item>
          <wd-form-item v-if="isSecretSupported" title="加签密钥" title-width="220rpx" prop="config.secret">
            <wd-input
              v-model="formData.config.secret"
              :maxlength="255"
              clearable
              placeholder="开启「加签」时填写，没有开启可不填"
            />
          </wd-form-item>
        </template>
        <!-- 凭证配置：邮件 -->
        <template v-if="isMail">
          <wd-form-item title="SMTP 主机" title-width="220rpx" prop="config.host">
            <wd-input v-model="formData.config.host" :maxlength="255" clearable placeholder="例如 smtp.qq.com" />
          </wd-form-item>
          <wd-form-item title="SMTP 端口" title-width="220rpx" prop="config.port">
            <wd-input-number v-model="formData.config.port" :min="1" :max="65535" :precision="0" />
          </wd-form-item>
          <wd-form-item title="开启 SSL" title-width="220rpx" prop="config.sslEnable" center>
            <wd-switch v-model="formData.config.sslEnable" />
          </wd-form-item>
          <wd-form-item title="SMTP 账号" title-width="220rpx" prop="config.username">
            <wd-input v-model="formData.config.username" :maxlength="255" clearable placeholder="例如 notice@example.com" />
          </wd-form-item>
          <wd-form-item title="SMTP 密码" title-width="220rpx" prop="config.password">
            <wd-input
              v-model="formData.config.password"
              :maxlength="255"
              show-password
              clearable
              placeholder="请输入 SMTP 密码或授权码"
            />
          </wd-form-item>
          <wd-form-item title="发件人邮箱" title-width="220rpx" prop="config.from">
            <wd-input v-model="formData.config.from" :maxlength="255" clearable placeholder="不填时使用 SMTP 账号" />
          </wd-form-item>
          <wd-form-item title="收件人邮箱" title-width="220rpx" prop="config.receivers">
            <view class="w-full">
              <view class="flex items-center gap-12rpx">
                <wd-input
                  v-model="receiverInput"
                  class="min-w-0 flex-1"
                  :maxlength="255"
                  clearable
                  placeholder="输入邮箱后添加"
                  @confirm="handleReceiverAdd"
                />
                <wd-button size="small" variant="plain" @click="handleReceiverAdd">
                  添加
                </wd-button>
              </view>
              <view v-if="formData.config.receivers?.length" class="mt-12rpx flex flex-wrap gap-12rpx">
                <wd-tag
                  v-for="receiver in formData.config.receivers"
                  :key="receiver"
                  closable
                  variant="light"
                  @close="handleReceiverRemove(receiver)"
                >
                  {{ receiver }}
                </wd-tag>
              </view>
            </view>
          </wd-form-item>
        </template>

        <wd-form-item title="状态" title-width="220rpx" prop="status" center>
          <wd-switch
            v-model="formData.status"
            :active-value="CommonStatusEnum.ENABLE"
            :inactive-value="CommonStatusEnum.DISABLE"
          />
        </wd-form-item>
        <wd-form-item title="备注" title-width="220rpx" prop="remark">
          <wd-textarea v-model="formData.remark" :maxlength="255" show-word-limit auto-height clearable placeholder="请输入备注" />
        </wd-form-item>
      </wd-cell-group>
    </wd-form>

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
