<!-- 发货通知新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesMdClientRespVO } from '@/api/mes/md/client'
import type { MesWmSalesNoticeRespVO, MesWmSalesNoticeSaveReqVO } from '@/api/mes/wm/sales-notice'

import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createSalesNotice, getSalesNotice, submitSalesNotice, updateSalesNotice } from '@/api/mes/wm/sales-notice'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus, showRecordNotFound } from '@/utils'
import { DICT_TYPE, MesAutoCodeRuleCode, MesWmSalesNoticeStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

import ClientFormPicker from '../../../md/client/components/client-form-picker.vue'
import SalesNoticeLineList from '../components/sales-notice-line-list.vue'

const props = defineProps<{
  id?: number | string
  mode?: 'finish' | string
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
const routeId = computed(() => props.id ? parseId(props.id) : undefined)
const routeMode = computed(() => String(props.mode || ''))
const currentMode = ref<string>()
const title = computed(() => {
  if (currentMode.value === 'finish') {
    return '执行出库'
  }
  return `${formData.value.id ? '编辑' : '新增'}发货通知`
})
const formLoading = ref(false)
const submitLoading = ref(false)
const codeLoading = ref(false)
type MesWmSalesNoticeFormData = Partial<MesWmSalesNoticeSaveReqVO & Pick<MesWmSalesNoticeRespVO, 'status' | 'clientCode' | 'clientName'>>
const formData = ref<MesWmSalesNoticeFormData>(getDefaultFormData())
const formSchema = createFormSchema({
  code: [{ required: true, message: '通知单编号不能为空' }],
  name: [{ required: true, message: '通知单名称不能为空' }],
  clientId: [{ required: true, message: '客户不能为空' }],
  salesDate: [{ required: true, message: '发货日期不能为空' }],
})
const formRef = ref<FormInstance>()
const pickerVisible = ref<Record<string, boolean>>({})
const isEditable = computed(() => {
  if (!formData.value.id) {
    return true
  }
  return (!currentMode.value || currentMode.value === 'update')
    && formData.value.status === MesWmSalesNoticeStatusEnum.PREPARE
})
const isFinish = computed(() => currentMode.value === 'finish' && formData.value.status === MesWmSalesNoticeStatusEnum.APPROVED)
const canFinish = computed(() => isFinish.value && hasAccessByCodes(['mes:wm-product-sales:create']))
const isHeaderReadonly = computed(() => isFinish.value || (Boolean(formData.value.id) && !isEditable.value))
const canSubmit = computed(() => (
  isEditable.value
  && formData.value.id
  && formData.value.status === MesWmSalesNoticeStatusEnum.PREPARE
))

/** 默认表单数据 */
function getDefaultFormData(): MesWmSalesNoticeFormData {
  return {}
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/salesnotice/index')
}

/** 加载发货通知详情 */
async function getDetail() {
  if (!formData.value.id) {
    return
  }
  const data = await getSalesNotice(formData.value.id)
  if (!data) {
    showRecordNotFound()
    return handleBack()
  }
  formData.value = data
}

/** 打开发货日期选择 */
function openSalesDatePicker() {
  if (isHeaderReadonly.value) {
    return
  }
  pickerVisible.value.salesDate = true
}

/** 客户变更 */
function handleClientChange(client?: MesMdClientRespVO) {
  formData.value.clientId = client?.id
  formData.value.clientCode = client?.code
  formData.value.clientName = client?.name
}

/** 生成通知单编号 */
async function handleGenerateCode() {
  if (codeLoading.value || isHeaderReadonly.value) {
    return
  }
  codeLoading.value = true
  try {
    formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_SALES_NOTICE_CODE)
  } finally {
    codeLoading.value = false
  }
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
    if (formData.value.id) {
      await updateSalesNotice(formData.value as MesWmSalesNoticeSaveReqVO)
      toast.success('修改成功')
    } else {
      const id = await createSalesNotice(formData.value as MesWmSalesNoticeSaveReqVO)
      toast.success('新增成功')
      formData.value.id = id
      formData.value.status = MesWmSalesNoticeStatusEnum.PREPARE
    }
    // 通知列表刷新
    uni.$emit('mes:wm:salesnotice:reload')
  } finally {
    formLoading.value = false
  }
}

/** 提交发货通知单 */
async function handleSubmitSalesNotice() {
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  if (!formData.value.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认提交该发货通知单？提交后将不能修改。',
    })
  } catch {
    return
  }
  submitLoading.value = true
  try {
    await updateSalesNotice(formData.value as MesWmSalesNoticeSaveReqVO)
    await submitSalesNotice(formData.value.id)
    toast.success('提交成功')
    // 通知列表刷新
    uni.$emit('mes:wm:salesnotice:reload')
    await getDetail()
  } finally {
    submitLoading.value = false
  }
}

/** 执行出库 */
function handleFinishSalesNotice() {
  if (!formData.value.id) {
    return
  }
  uni.navigateTo({ url: `/pages-mes/wm/productsales/form/index?noticeId=${formData.value.id}` })
}

/** 初始化 */
onMounted(async () => {
  if (props.id != null && !routeId.value) {
    return handleBack()
  }
  formData.value.id = routeId.value
  currentMode.value = routeMode.value
  await getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="通知单编号" title-width="200rpx" prop="code">
            <view class="flex items-center gap-16rpx">
              <wd-input
                v-model="formData.code"
                class="min-w-0 flex-1"
                clearable
                :disabled="isHeaderReadonly"
                placeholder="请输入通知单编号"
              />
              <wd-button v-if="!isHeaderReadonly" size="small" type="primary" :loading="codeLoading" @click="handleGenerateCode">
                生成
              </wd-button>
            </view>
          </wd-form-item>
          <wd-form-item title="通知单名称" title-width="200rpx" prop="name">
            <wd-input v-model="formData.name" clearable :disabled="isHeaderReadonly" placeholder="请输入通知单名称" />
          </wd-form-item>
          <wd-form-item title="销售订单编号" title-width="200rpx" prop="salesOrderCode">
            <wd-input v-model="formData.salesOrderCode" clearable :disabled="isHeaderReadonly" placeholder="请输入销售订单编号" />
          </wd-form-item>
          <ClientFormPicker
            v-model="formData.clientId"
            label="客户"
            label-width="200rpx"
            prop="clientId"
            placeholder="请选择客户"
            :disabled="isHeaderReadonly"
            @change="handleClientChange"
          />
          <wd-form-item
            title="发货日期"
            title-width="200rpx"
            prop="salesDate"
            is-link
            placeholder="请选择发货日期"
            :value="formatDateTime(formData.salesDate)"
            @click="openSalesDatePicker"
          />
          <wd-datetime-picker
            v-model:visible="pickerVisible.salesDate"
            :model-value="formData.salesDate ?? ''"
            title="请选择发货日期"
            type="datetime"
            @update:model-value="formData.salesDate = $event === '' ? undefined : $event"
          />
          <wd-form-item v-if="formData.id" title="单据状态" title-width="200rpx" prop="status">
            <dict-tag :type="DICT_TYPE.MES_WM_SALES_NOTICE_STATUS" :value="formData.status" />
          </wd-form-item>
          <wd-form-item title="收货人" title-width="200rpx" prop="recipientName">
            <wd-input v-model="formData.recipientName" clearable :disabled="isHeaderReadonly" placeholder="请输入收货人" />
          </wd-form-item>
          <wd-form-item title="联系方式" title-width="200rpx" prop="recipientTelephone">
            <wd-input v-model="formData.recipientTelephone" clearable :disabled="isHeaderReadonly" placeholder="请输入联系方式" />
          </wd-form-item>
          <wd-form-item title="收货地址" title-width="200rpx" prop="recipientAddress">
            <wd-input v-model="formData.recipientAddress" clearable :disabled="isHeaderReadonly" placeholder="请输入收货地址" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="200rpx" prop="remark">
            <wd-textarea
              v-model="formData.remark"
              placeholder="请输入备注"
              :disabled="isHeaderReadonly"
              :maxlength="200"
              show-word-limit
              clearable
            />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
      <SalesNoticeLineList v-if="formData.id" :notice-id="formData.id" :readonly="!isEditable" />
      <view class="h-180rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="isEditable"
          class="flex-1"
          type="primary"
          :loading="formLoading" @click="handleSubmit"
        >
          保存
        </wd-button>
        <wd-button
          v-if="canSubmit"
          class="flex-1"
          type="warning"
          :loading="submitLoading" @click="handleSubmitSalesNotice"
        >
          提交
        </wd-button>
        <wd-button
          v-if="canFinish"
          class="flex-1"
          type="success"
          @click="handleFinishSalesNotice"
        >
          执行出库
        </wd-button>
      </view>
    </view>
  </view>
</template>
