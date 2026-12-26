<!-- 告警配置新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { IotAlertConfigSaveReqVO } from '@/api/iot/alert/config'
import type { IotSceneRuleRespVO } from '@/api/iot/rule/scene'

import { computed, onMounted, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createAlertConfig, getAlertConfig, updateAlertConfig } from '@/api/iot/alert/config'
import { getSimpleSceneRuleList } from '@/api/iot/rule/scene'
import { getIntDictOptions } from '@/hooks/useDict'
import MailTemplateFormPicker from '@/components/system-select/mail-template-form-picker.vue'
import NotifyTemplateFormPicker from '@/components/system-select/notify-template-form-picker.vue'
import SmsTemplateFormPicker from '@/components/system-select/sms-template-form-picker.vue'
import UserFormPicker from '@/components/system-select/user-form-picker.vue'
import SceneRuleFormPicker from '@/pages-iot/rule/scene/components/scene-rule-form-picker.vue'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE, IotAlertReceiveTypeEnum } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}告警配置`)
const formLoading = ref(false)
const sceneRuleOptions = ref<IotSceneRuleRespVO[]>([])
const formData = ref<Omit<IotAlertConfigSaveReqVO, 'level'> & { level?: number }>({
  id: undefined,
  name: '',
  description: '',
  level: undefined,
  status: CommonStatusEnum.ENABLE,
  sceneRuleIds: [],
  receiveUserIds: [],
  receiveTypes: [],
}) // 表单数据，告警级别初始未选择
const formSchema = createFormSchema(() => ({
  name: [{ required: true, message: '配置名称不能为空' }],
  level: [{ required: true, message: '告警级别不能为空' }],
  status: [{ required: true, message: '配置状态不能为空' }],
  sceneRuleIds: [{ required: true, message: '场景规则不能为空' }],
  receiveUserIds: [{ required: true, message: '接收用户不能为空' }],
  receiveTypes: [{ required: true, message: '接收类型不能为空' }],
  smsTemplateCode: [{ required: () => !!formData.value.receiveTypes?.includes(IotAlertReceiveTypeEnum.SMS), message: '短信模板不能为空' }],
  mailTemplateCode: [{ required: () => !!formData.value.receiveTypes?.includes(IotAlertReceiveTypeEnum.MAIL), message: '邮件模板不能为空' }],
  notifyTemplateCode: [{ required: () => !!formData.value.receiveTypes?.includes(IotAlertReceiveTypeEnum.NOTIFY), message: '站内信模板不能为空' }],
}))
const formRef = ref<FormInstance>()

/** 切换接收类型时清理无效模板 */
watch(() => formData.value.receiveTypes, (types) => {
  if (!types?.includes(IotAlertReceiveTypeEnum.SMS)) {
    formData.value.smsTemplateCode = undefined
  }
  if (!types?.includes(IotAlertReceiveTypeEnum.MAIL)) {
    formData.value.mailTemplateCode = undefined
  }
  if (!types?.includes(IotAlertReceiveTypeEnum.NOTIFY)) {
    formData.value.notifyTemplateCode = undefined
  }
}, { deep: true })

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-iot/alert/config/index')
}

/** 加载告警配置详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    formData.value = await getAlertConfig(id)
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 加载场景规则选项 */
async function loadOptions() {
  sceneRuleOptions.value = await getSimpleSceneRuleList()
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value?.id) {
    return
  }
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as IotAlertConfigSaveReqVO // 表单校验已保证告警级别必填
    if (formData.value.id) {
      await updateAlertConfig(data)
      toast.success('修改成功')
    } else {
      await createAlertConfig(data)
      toast.success('新增成功')
    }
    uni.$emit('iot:alert-config:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await loadOptions()
  await getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar :title="title" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 表单区域 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="配置名称" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入配置名称" clearable />
          </wd-form-item>
          <wd-form-item title="告警级别" title-width="220rpx" center prop="level">
            <wd-radio-group v-model="formData.level" type="button">
              <wd-radio
                v-for="dict in getIntDictOptions(DICT_TYPE.IOT_ALERT_LEVEL)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </wd-radio>
            </wd-radio-group>
          </wd-form-item>
          <wd-form-item title="配置状态" title-width="220rpx" center prop="status">
            <wd-radio-group v-model="formData.status" type="button">
              <wd-radio
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </wd-radio>
            </wd-radio-group>
          </wd-form-item>
          <SceneRuleFormPicker v-model="formData.sceneRuleIds" prop="sceneRuleIds" :columns="sceneRuleOptions" label-width="220rpx" />
          <UserFormPicker v-model="formData.receiveUserIds" label="接收用户" label-width="220rpx" prop="receiveUserIds" type="checkbox" />
          <yd-form-picker
            v-model="formData.receiveTypes"
            label="接收类型"
            prop="receiveTypes"
            :dict-type="DICT_TYPE.IOT_ALERT_RECEIVE_TYPE"
            type="checkbox"
            filterable
            placeholder="请选择接收类型"
            label-width="220rpx"
          />
          <SmsTemplateFormPicker
            v-if="formData.receiveTypes?.includes(IotAlertReceiveTypeEnum.SMS)"
            v-model="formData.smsTemplateCode"
            prop="smsTemplateCode"
          />
          <MailTemplateFormPicker
            v-if="formData.receiveTypes?.includes(IotAlertReceiveTypeEnum.MAIL)"
            v-model="formData.mailTemplateCode"
            prop="mailTemplateCode"
          />
          <NotifyTemplateFormPicker
            v-if="formData.receiveTypes?.includes(IotAlertReceiveTypeEnum.NOTIFY)"
            v-model="formData.notifyTemplateCode"
            prop="notifyTemplateCode"
          />
          <wd-form-item title="配置描述" title-width="220rpx" prop="description">
            <wd-textarea v-model="formData.description" placeholder="请输入配置描述" :maxlength="300" show-word-limit />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
    </view>

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
