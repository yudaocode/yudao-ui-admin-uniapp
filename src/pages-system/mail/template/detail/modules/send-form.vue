<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MailTemplateRespVO } from '@/api/system/mail/template'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref, watch } from 'vue'

import { sendMail } from '@/api/system/mail/template'
import { isEmail } from '@/utils/validator'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  modelValue: boolean
  template?: MailTemplateRespVO
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'success': []
}>()

const toast = useToast()
const visible = computed({
  get() {
    return props.modelValue
  },
  set(value: boolean) {
    emit('update:modelValue', value)
  },
}) // 发送弹窗显示状态
const sendLoading = ref(false) // 发送中
const sendFormRef = ref<FormInstance>() // 发送表单组件引用
const sendFormData = ref({
  content: '',
  toMails: '',
  ccMails: '',
  bccMails: '',
  templateParams: {} as Record<string, string>,
}) // 发送表单数据
const sendFormSchema = createFormSchema(() => {
  return {
    toMails: [{ required: true, message: '收件邮箱不能为空' }],
    ...Object.fromEntries(
      (props.template?.params || []).map(param => [
        `templateParams.${param}`,
        [{ required: true, message: `参数 ${param} 不能为空` }],
      ]),
    ),
  }
})

/** 拆分并校验邮箱列表，格式错误时返回 null */
function normalizeMailList(text: string) {
  const list = text
    .split(/[,，;；\s]+/)
    .map(s => s.trim())
    .filter(Boolean)
  const invalid = list.find(item => !isEmail(item))
  if (invalid) {
    toast.warning(`邮箱格式不正确：${invalid}`)
    return null
  }
  return list
}

/** 初始化发送表单 */
function initSendForm() {
  sendFormData.value = {
    content: props.template?.content || '',
    toMails: '',
    ccMails: '',
    bccMails: '',
    templateParams: {},
  }
  if (props.template?.params) {
    props.template.params.forEach((param) => {
      sendFormData.value.templateParams[param] = ''
    })
  }
}

/** 发送测试邮件 */
async function handleSendSubmit() {
  // 校验表单
  const { valid } = await sendFormRef.value.validate()
  if (!valid) return
  const toMails = normalizeMailList(sendFormData.value.toMails)
  if (!toMails || toMails.length === 0) return
  const ccMails = normalizeMailList(sendFormData.value.ccMails)
  if (ccMails === null) return
  const bccMails = normalizeMailList(sendFormData.value.bccMails)
  if (bccMails === null) return
  sendLoading.value = true
  try {
    // 提交请求
    await sendMail({
      templateCode: props.template?.code || '',
      templateParams: sendFormData.value.templateParams,
      toMails,
      ccMails: ccMails.length > 0 ? ccMails : undefined,
      bccMails: bccMails.length > 0 ? bccMails : undefined,
    })
    toast.success('邮件发送成功')
    emit('success')
    visible.value = false
  } finally {
    sendLoading.value = false
  }
}

/** 打开弹窗时重置发送表单 */
watch(
  () => props.modelValue,
  (val) => {
    if (val) {
      initSendForm()
    }
  },
)
</script>

<template>
  <wd-popup v-model="visible" position="bottom" closable custom-style="border-radius: 16rpx 16rpx 0 0;">
    <view class="p-24rpx">
      <view class="mb-24rpx text-32rpx text-[#333] font-semibold">
        发送测试邮件
      </view>
      <wd-form ref="sendFormRef" :model="sendFormData" :schema="sendFormSchema">
        <wd-cell-group border>
          <wd-form-item title="模板内容" title-width="180rpx">
            <wd-textarea
              v-model="sendFormData.content"
              disabled
              :rows="3"
            />
          </wd-form-item>
          <wd-form-item title="收件邮箱" title-width="180rpx" prop="toMails">
            <wd-input
              v-model="sendFormData.toMails"
              clearable
              placeholder="多个邮箱用逗号分隔"
            />
          </wd-form-item>
          <wd-form-item title="抄送邮箱" title-width="180rpx">
            <wd-input
              v-model="sendFormData.ccMails"
              clearable
              placeholder="多个邮箱用逗号分隔"
            />
          </wd-form-item>
          <wd-form-item title="密送邮箱" title-width="180rpx">
            <wd-input
              v-model="sendFormData.bccMails"
              clearable
              placeholder="多个邮箱用逗号分隔"
            />
          </wd-form-item>
          <template v-for="param in template?.params" :key="param">
            <wd-form-item :title="`参数 ${param}`" title-width="180rpx" :prop="`templateParams.${param}`">
              <wd-input
                v-model="sendFormData.templateParams[param]"
                clearable
                :placeholder="`请输入参数 ${param}`"
              />
            </wd-form-item>
          </template>
        </wd-cell-group>
      </wd-form>
      <view class="mt-24rpx">
        <wd-button type="primary" block :loading="sendLoading" @click="handleSendSubmit">
          发送
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>
