<!-- 跟进记录新增表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { CrmBusinessRespVO } from '@/api/crm/business'
import type { CrmContactRespVO } from '@/api/crm/contact'
import type { CrmFollowUpRecordSaveReqVO } from '@/api/crm/followup'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getBusinessListByCustomer } from '@/api/crm/business'
import { getContactListByCustomer } from '@/api/crm/contact'
import { createFollowUpRecord } from '@/api/crm/followup'
import { getIntDictOptions } from '@/hooks/useDict'
import BusinessFormPicker from '@/pages-crm/business/components/business-form-picker.vue'
import ContactFormPicker from '@/pages-crm/contact/components/contact-form-picker.vue'
import { delay, navigateBackPlus } from '@/utils'
import { BizTypeEnum, DICT_TYPE } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ bizId?: number | any, bizType?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const bizId = computed(() => parseId(props.bizId) as number)
const bizType = computed(() => Number(props.bizType))
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const nextTimeVisible = ref(false)
const contactOptions = ref<CrmContactRespVO[]>([])
const businessOptions = ref<CrmBusinessRespVO[]>([])
const formData = ref<CrmFollowUpRecordSaveReqVO>({
  bizId: bizId.value,
  bizType: bizType.value,
  type: undefined,
  content: '',
  nextTime: undefined,
  picUrls: [],
  fileUrls: [],
  contactIds: [],
  businessIds: [],
})
const formSchema = createFormSchema({
  type: [{ required: true, message: '跟进类型不能为空' }],
  content: [{ required: true, message: '跟进内容不能为空' }],
  nextTime: [{ required: true, message: '下次联系时间不能为空' }],
})
const canSelectRelated = computed(() => bizType.value === BizTypeEnum.CRM_CUSTOMER)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await createFollowUpRecord({
      ...formData.value,
      bizId: bizId.value,
      bizType: bizType.value,
      businessIds: formData.value.businessIds || [],
      contactIds: formData.value.contactIds || [],
      fileUrls: formData.value.fileUrls || [],
      picUrls: formData.value.picUrls || [],
    })
    toast.success('保存成功')
    // 通知列表刷新并返回
    uni.$emit('crm:followup:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 加载关联联系人和商机选项（仅客户支持关联） */
async function loadRelatedOptions() {
  if (!canSelectRelated.value || !bizId.value) {
    return
  }
  const [contactList, businessList] = await Promise.all([
    getContactListByCustomer(bizId.value),
    getBusinessListByCustomer(bizId.value),
  ])
  contactOptions.value = contactList
  businessOptions.value = businessList
}

/** 初始化 */
onMounted(loadRelatedOptions)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="写跟进"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单区域 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="跟进类型" title-width="200rpx" prop="type" center>
            <wd-radio-group v-model="formData.type" type="button">
              <wd-radio v-for="dict in getIntDictOptions(DICT_TYPE.CRM_FOLLOW_UP_TYPE)" :key="dict.value" :value="dict.value">
                {{ dict.label }}
              </wd-radio>
            </wd-radio-group>
          </wd-form-item>
          <wd-form-item title="跟进内容" title-width="200rpx" prop="content">
            <wd-textarea v-model="formData.content" placeholder="请输入跟进内容" :maxlength="500" show-word-limit clearable />
          </wd-form-item>
          <wd-form-item title="下次联系" title-width="200rpx" prop="nextTime" is-link :value="formatDate(formData.nextTime)" placeholder="请选择下次联系时间" @click="nextTimeVisible = true" />
          <wd-datetime-picker v-model:visible="nextTimeVisible" :model-value="formData.nextTime ?? ''" title="请选择下次联系时间" type="date" @update:model-value="formData.nextTime = $event === '' ? undefined : $event" />
          <wd-form-item title="图片" title-width="200rpx">
            <yd-upload-imgs v-model="formData.picUrls" directory="crm/followup" :max-number="9" />
          </wd-form-item>
          <wd-form-item title="附件" title-width="200rpx">
            <yd-upload-file v-model="formData.fileUrls" directory="crm/followup" :max-number="9" />
          </wd-form-item>
          <template v-if="canSelectRelated">
            <ContactFormPicker v-model="formData.contactIds" label="关联联系人" :options="contactOptions" type="checkbox" placeholder="请选择关联联系人" />
            <BusinessFormPicker v-model="formData.businessIds" label="关联商机" :options="businessOptions" type="checkbox" placeholder="请选择关联商机" />
          </template>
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
