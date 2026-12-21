<!-- 采购退货新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesMdVendorRespVO } from '@/api/mes/md/vendor'
import type { MesWmReturnVendorRespVO, MesWmReturnVendorSaveReqVO } from '@/api/mes/wm/return-vendor'

import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  checkReturnVendorQuantity,
  createReturnVendor,
  finishReturnVendor,
  getReturnVendor,
  stockReturnVendor,
  submitReturnVendor,
  updateReturnVendor,
} from '@/api/mes/wm/return-vendor'
import { delay, navigateBackPlus, showRecordNotFound } from '@/utils'
import { DICT_TYPE, MesAutoCodeRuleCode, MesWmReturnVendorStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

import VendorFormPicker from '../../../md/vendor/components/vendor-form-picker.vue'
import ReturnVendorLineList from '../components/return-vendor-line-list.vue'

const props = defineProps<{
  id?: number | string
  mode?: 'stock' | 'finish' | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const dialog = useDialog()
const toast = useToast()
const routeId = computed(() => props.id ? parseId(props.id) : undefined)
const routeMode = computed(() => String(props.mode || ''))
const currentMode = ref<string>()
const title = computed(() => {
  if (currentMode.value === 'stock') {
    return '执行拣货'
  }
  if (currentMode.value === 'finish') {
    return '完成退货'
  }
  return `${formData.value.id ? '编辑' : '新增'}采购退货`
})
const formLoading = ref(false)
const submitLoading = ref(false)
const stockLoading = ref(false) // 拣货状态
const finishLoading = ref(false) // 退货状态
const codeLoading = ref(false)
type MesWmReturnVendorFormData = Partial<MesWmReturnVendorSaveReqVO & Pick<MesWmReturnVendorRespVO, 'status' | 'vendorCode' | 'vendorName' | 'vendorNickname'>>
const formData = ref<MesWmReturnVendorFormData>(getDefaultFormData())
const formSchema = createFormSchema({
  code: [{ required: true, message: '退货单编号不能为空' }],
  name: [{ required: true, message: '退货单名称不能为空' }],
  vendorId: [{ required: true, message: '供应商不能为空' }],
  returnDate: [{ required: true, message: '退货日期不能为空' }],
})
const formRef = ref<FormInstance>()
const pickerVisible = ref<Record<string, boolean>>({})
const isEditable = computed(() => {
  if (!formData.value.id) {
    return true
  }
  return (!currentMode.value || currentMode.value === 'update')
    && formData.value.status === MesWmReturnVendorStatusEnum.PREPARE
})
const isStock = computed(() => currentMode.value === 'stock' && formData.value.status === MesWmReturnVendorStatusEnum.APPROVING)
const isFinish = computed(() => currentMode.value === 'finish' && formData.value.status === MesWmReturnVendorStatusEnum.APPROVED)
const isHeaderReadonly = computed(() => isStock.value || isFinish.value || (Boolean(formData.value.id) && !isEditable.value))
const canSubmit = computed(() => (
  isEditable.value
  && formData.value.id
  && formData.value.status === MesWmReturnVendorStatusEnum.PREPARE
))

/** 默认表单数据 */
function getDefaultFormData(): MesWmReturnVendorFormData {
  return {}
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/returnvendor/index')
}

/** 加载采购退货详情 */
async function getDetail() {
  if (!formData.value.id) {
    return
  }
  const data = await getReturnVendor(formData.value.id)
  if (!data) {
    showRecordNotFound()
    return handleBack()
  }
  formData.value = data
}

/** 打开退货日期选择 */
function openReturnDatePicker() {
  if (isHeaderReadonly.value) {
    return
  }
  pickerVisible.value.returnDate = true
}

/** 供应商变更 */
function handleVendorChange(vendor?: MesMdVendorRespVO) {
  formData.value.vendorId = vendor?.id
  formData.value.vendorCode = vendor?.code
  formData.value.vendorName = vendor?.name
  formData.value.vendorNickname = vendor?.nickname
}

/** 生成退货单编号 */
async function handleGenerateCode() {
  if (codeLoading.value || isHeaderReadonly.value) {
    return
  }
  codeLoading.value = true
  try {
    formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_RETURN_VENDOR_CODE)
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
      await updateReturnVendor(formData.value as MesWmReturnVendorSaveReqVO)
      toast.success('修改成功')
    } else {
      const id = await createReturnVendor(formData.value as MesWmReturnVendorSaveReqVO)
      toast.success('新增成功')
      formData.value.id = id
      formData.value.status = MesWmReturnVendorStatusEnum.PREPARE
    }
    // 通知列表刷新
    uni.$emit('mes:wm:returnvendor:reload')
  } finally {
    formLoading.value = false
  }
}

/** 提交供应商退货单 */
async function handleSubmitReturnVendor() {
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
      msg: '确认提交该退货单？提交后将不能修改。',
    })
  } catch {
    return
  }
  submitLoading.value = true
  try {
    await updateReturnVendor(formData.value as MesWmReturnVendorSaveReqVO)
    await submitReturnVendor(formData.value.id)
    toast.success('提交成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:returnvendor:reload')
    delay(handleBack)
  } finally {
    submitLoading.value = false
  }
}

/** 执行拣货 */
async function handleStockReturnVendor() {
  if (!formData.value.id) {
    return
  }
  stockLoading.value = true
  try {
    const quantityMatch = await checkReturnVendorQuantity(formData.value.id)
    try {
      if (!quantityMatch) {
        await dialog.confirm({
          title: '提示',
          msg: '退货数量与拣货数量不一致，确认执行拣货？',
        })
      } else {
        await dialog.confirm({
          title: '提示',
          msg: '确认执行拣货？执行后供应商退货单将进入待执行退货状态。',
        })
      }
    } catch {
      return
    }
    await stockReturnVendor(formData.value.id)
    toast.success('拣货成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:returnvendor:reload')
    delay(handleBack)
  } finally {
    stockLoading.value = false
  }
}

/** 完成退货 */
async function handleFinishReturnVendor() {
  if (!formData.value.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认完成该退货单并执行退货？',
    })
  } catch {
    return
  }
  finishLoading.value = true
  try {
    await finishReturnVendor(formData.value.id)
    toast.success('完成成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:returnvendor:reload')
    delay(handleBack)
  } finally {
    finishLoading.value = false
  }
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
          <wd-form-item title="退货单编号" title-width="200rpx" prop="code">
            <view class="flex items-center gap-16rpx">
              <wd-input
                v-model="formData.code"
                class="min-w-0 flex-1"
                clearable
                :disabled="isHeaderReadonly"
                placeholder="请输入退货单编号"
              />
              <wd-button v-if="!isHeaderReadonly" size="small" type="primary" :loading="codeLoading" @click="handleGenerateCode">
                生成
              </wd-button>
            </view>
          </wd-form-item>
          <wd-form-item title="退货单名称" title-width="200rpx" prop="name">
            <wd-input v-model="formData.name" clearable :disabled="isHeaderReadonly" placeholder="请输入退货单名称" />
          </wd-form-item>
          <wd-form-item title="采购订单号" title-width="200rpx" prop="purchaseOrderCode">
            <wd-input v-model="formData.purchaseOrderCode" clearable :disabled="isHeaderReadonly" placeholder="请输入采购订单号" />
          </wd-form-item>
          <VendorFormPicker
            v-model="formData.vendorId"
            label="供应商"
            label-width="200rpx"
            prop="vendorId"
            placeholder="请选择供应商"
            :disabled="isHeaderReadonly"
            @change="handleVendorChange"
          />
          <wd-form-item
            title="退货日期"
            title-width="200rpx"
            prop="returnDate"
            is-link
            placeholder="请选择退货日期"
            :value="formatDateTime(formData.returnDate)"
            @click="openReturnDatePicker"
          />
          <wd-datetime-picker
            v-model:visible="pickerVisible.returnDate"
            :model-value="formData.returnDate ?? ''"
            title="请选择退货日期"
            type="datetime"
            @update:model-value="formData.returnDate = $event === '' ? undefined : $event"
          />
          <wd-form-item v-if="formData.id" title="单据状态" title-width="200rpx" prop="status">
            <dict-tag :type="DICT_TYPE.MES_WM_RETURN_VENDOR_STATUS" :value="formData.status" />
          </wd-form-item>
          <wd-form-item title="退货原因" title-width="200rpx" prop="returnReason">
            <wd-textarea
              v-model="formData.returnReason"
              placeholder="请输入退货原因"
              :disabled="isHeaderReadonly"
              :maxlength="200"
              show-word-limit
              clearable
            />
          </wd-form-item>
          <wd-form-item title="运单号" title-width="200rpx" prop="transportCode">
            <wd-input v-model="formData.transportCode" clearable :disabled="isHeaderReadonly" placeholder="请输入运单号" />
          </wd-form-item>
          <wd-form-item title="联系电话" title-width="200rpx" prop="transportTelephone">
            <wd-input v-model="formData.transportTelephone" clearable :disabled="isHeaderReadonly" placeholder="请输入联系电话" />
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
      <ReturnVendorLineList
        v-if="formData.id"
        :return-id="formData.id"
        :vendor-id="formData.vendorId"
        :readonly="!isEditable"
        :stock-mode="isStock"
      />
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
          :loading="submitLoading" @click="handleSubmitReturnVendor"
        >
          提交
        </wd-button>
        <wd-button
          v-if="isStock"
          class="flex-1"
          type="success"
          :loading="stockLoading" @click="handleStockReturnVendor"
        >
          执行拣货
        </wd-button>
        <wd-button
          v-if="isFinish"
          class="flex-1"
          type="success"
          :loading="finishLoading" @click="handleFinishReturnVendor"
        >
          完成退货
        </wd-button>
      </view>
    </view>
  </view>
</template>
