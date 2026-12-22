<!-- 付款单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { ErpFinancePaymentRespVO, ErpFinancePaymentSaveReqVO } from '@/api/erp/finance/payment'

import { computed, onMounted, reactive, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createFinancePayment, getFinancePayment, updateFinancePayment } from '@/api/erp/finance/payment'
import UserFormPicker from '@/components/system-select/user-form-picker.vue'
import AccountFormPicker from '@/pages-erp/finance/account/components/account-form-picker.vue'
import SupplierFormPicker from '@/pages-erp/purchase/supplier/components/supplier-form-picker.vue'
import { roundPrice } from '@/pages-erp/utils'
import { delay, navigateBackPlus } from '@/utils'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils/id'
import { formatYuan, toNumber } from '@/utils/number'
import { createFormSchema } from '@/utils/wot'

import PaymentItemForm from './modules/payment-item-form.vue'

/** 表单数据：提交字段 + 页面展示/汇总字段，明细含前端计算字段，提交时按 ErpFinancePaymentSaveReqVO 发送 */
type FinancePaymentFormData = Omit<ErpFinancePaymentSaveReqVO, 'items'> & Record<string, any> & { items: Record<string, any>[] }

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}付款单`)
const formLoading = ref(false)
const formData = ref<FinancePaymentFormData>({
  id: undefined,
  no: undefined,
  supplierId: undefined,
  accountId: undefined,
  financeUserId: undefined,
  paymentTime: Date.now(),
  remark: undefined,
  fileUrl: '',
  totalPrice: 0,
  discountPrice: 0,
  paymentPrice: 0,
  items: [],
})
const formRef = ref<FormInstance>()
const itemEditorRef = ref<InstanceType<typeof PaymentItemForm>>()
const dateVisible = reactive({
  paymentTime: false,
})
const formSchema = createFormSchema({
  supplierId: [{ required: true, message: '供应商不能为空' }],
  accountId: [{ required: true, message: '付款账户不能为空' }],
  paymentTime: [{ required: true, message: '付款时间不能为空' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-erp/finance/payment/index')
}

/** 刷新付款金额 */
function refreshAmount() {
  const items = Array.isArray(formData.value.items) ? formData.value.items : []
  const totalPrice = items.reduce((sum, item) => sum + toNumber(item.paymentPrice), 0)
  formData.value.totalPrice = roundPrice(totalPrice)
  formData.value.paymentPrice = roundPrice(totalPrice - toNumber(formData.value.discountPrice))
}

/** 加载付款单详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  let data: ErpFinancePaymentRespVO | null
  try {
    toast.loading('加载中...')
    data = await getFinancePayment(id)
    if (data) {
      formData.value = data
      refreshAmount()
    }
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
  if (!data) {
    toast.warning('记录不存在或已删除')
    return delay(handleBack)
  }
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid || !itemEditorRef.value?.validate()) {
    return
  }

  refreshAmount()
  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateFinancePayment(formData.value as ErpFinancePaymentSaveReqVO)
      toast.success('修改成功')
    } else {
      await createFinancePayment(formData.value as ErpFinancePaymentSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('erp:finance-payment:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

watch(() => [formData.value.items, formData.value.discountPrice], refreshAmount, { deep: true })

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar :title="title" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 表单 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-cell title="付款单号" :value="formData.no || '保存时自动生成'" />
          <wd-form-item title="付款时间" title-width="220rpx" prop="paymentTime" is-link :value="formatDate(formData.paymentTime)" placeholder="请选择付款时间" @click="dateVisible.paymentTime = true" />
          <wd-datetime-picker v-model="formData.paymentTime" v-model:visible="dateVisible.paymentTime" title="请选择付款时间" type="date" />
          <SupplierFormPicker v-model="formData.supplierId" prop="supplierId" />
          <UserFormPicker v-model="formData.financeUserId" label="财务人员" label-width="220rpx" placeholder="请选择财务人员" />
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="500" show-word-limit clearable />
          </wd-form-item>
          <wd-form-item title="附件" title-width="220rpx" prop="fileUrl">
            <yd-upload-file v-model="formData.fileUrl" />
          </wd-form-item>
        </wd-cell-group>

        <!-- 付款明细 -->
        <view class="flex items-center justify-between px-24rpx py-16rpx">
          <text class="text-28rpx text-[#333] font-semibold">采购入库、退货单</text>
          <view class="flex gap-12rpx">
            <wd-button size="small" type="primary" variant="plain" @click="itemEditorRef?.openPurchaseInPicker()">
              采购入库
            </wd-button>
            <wd-button size="small" type="primary" variant="plain" @click="itemEditorRef?.openPurchaseReturnPicker()">
              采购退货
            </wd-button>
          </view>
        </view>
        <view class="px-24rpx">
          <PaymentItemForm ref="itemEditorRef" v-model="formData.items" :supplier-id="formData.supplierId" />
        </view>

        <!-- 付款信息 -->
        <view class="flex items-center justify-between px-24rpx py-16rpx">
          <text class="text-28rpx text-[#333] font-semibold">付款信息</text>
        </view>
        <wd-cell-group border>
          <AccountFormPicker v-model="formData.accountId" label="付款账户" label-width="220rpx" prop="accountId" placeholder="请选择付款账户" :auto-select="props.id == null" />
          <wd-cell title="合计付款" :value="formatYuan(formData.totalPrice)" />
          <wd-form-item title="优惠金额" title-width="220rpx" prop="discountPrice" center>
            <wd-input-number v-model="formData.discountPrice" :min="0" :precision="2" />
          </wd-form-item>
          <wd-cell title="实际付款" :value="formatYuan(formData.paymentPrice)" />
        </wd-cell-group>
      </wd-form>

      <!-- 底部留白：避免内容被固定操作栏遮挡 -->
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
