<!-- 采购退货新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { ErpPurchaseOrderRespVO } from '@/api/erp/purchase/order'
import type { ErpPurchaseReturnRespVO, ErpPurchaseReturnSaveReqVO } from '@/api/erp/purchase/return'
import type { ErpWarehouseRespVO } from '@/api/erp/stock/warehouse'

import { computed, onMounted, reactive, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createPurchaseReturn, getPurchaseReturn, updatePurchaseReturn } from '@/api/erp/purchase/return'
import { getSimpleWarehouseList } from '@/api/erp/stock/warehouse'
import AccountFormPicker from '@/pages-erp/finance/account/components/account-form-picker.vue'
import SupplierFormPicker from '@/pages-erp/purchase/supplier/components/supplier-form-picker.vue'
import { calculatePercentPrice, roundCount, roundPrice } from '@/pages-erp/utils'
import { delay, navigateBackPlus } from '@/utils'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils/id'
import { formatYuan, toNumber } from '@/utils/number'
import { buildStatusOptions } from '@/utils/format'
import { createFormSchema } from '@/utils/wot'

import PurchaseOrderReturnPicker from './modules/purchase-order-return-picker.vue'
import ReturnItemForm from './modules/return-item-form.vue'

/** 表单数据：提交字段 + 页面展示/汇总字段，明细含前端计算字段，提交时按 ErpPurchaseReturnSaveReqVO 发送 */
type PurchaseReturnFormData = Omit<ErpPurchaseReturnSaveReqVO, 'items'> & Record<string, any> & { items: Record<string, any>[] }

const props = defineProps<{ id?: number | string }>()
definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}采购退货`)
const formLoading = ref(false)
const formData = ref<PurchaseReturnFormData>({
  id: undefined,
  no: undefined,
  supplierId: undefined,
  orderId: undefined,
  accountId: undefined,
  returnTime: Date.now(),
  orderNo: undefined,
  remark: undefined,
  fileUrl: '',
  discountPercent: 0,
  discountPrice: 0,
  totalPrice: 0,
  otherPrice: 0,
  items: [],
})
const formRef = ref<FormInstance>()
const itemEditorRef = ref<InstanceType<typeof ReturnItemForm>>()
const orderSelectorRef = ref<InstanceType<typeof PurchaseOrderReturnPicker>>()
const warehouseOptions = ref<ErpWarehouseRespVO[]>([])
const dateVisible = reactive({ returnTime: false })
const formSchema = createFormSchema({
  supplierId: [{ required: true, message: '供应商不能为空，请先选择采购订单' }],
  returnTime: [{ required: true, message: '退货时间不能为空' }],
  accountId: [{ required: true, message: '结算账户不能为空' }],
})
const preOtherPrice = computed(() => Number(formData.value.totalPrice || 0) - Number(formData.value.otherPrice || 0))

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-erp/purchase/return/index')
}

/** 刷新退货金额 */
function refreshAmount() {
  const items = Array.isArray(formData.value.items) ? formData.value.items : []
  const totalCount = items.reduce((sum, item) => sum + toNumber(item.count), 0)
  const totalPrice = items.reduce((sum, item) => sum + toNumber(item.totalPrice), 0)
  const discountPrice = calculatePercentPrice(totalPrice, formData.value.discountPercent) ?? 0
  formData.value.totalCount = roundCount(totalCount)
  formData.value.discountPrice = discountPrice
  formData.value.totalPrice = roundPrice(totalPrice - discountPrice + toNumber(formData.value.otherPrice))
}

/** 加载基础选项 */
async function loadOptions() {
  const warehouses = await getSimpleWarehouseList()
  warehouseOptions.value = buildStatusOptions(warehouses || [])
}

/** 加载采购退货详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  let data: ErpPurchaseReturnRespVO | null
  try {
    toast.loading('加载中...')
    data = await getPurchaseReturn(id)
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

/** 打开采购订单选择器 */
function openOrderSelector() {
  orderSelectorRef.value?.open()
}

/** 选择采购订单后回填 */
function handlePurchaseOrderChange(order: ErpPurchaseOrderRespVO) {
  formData.value.orderId = order.id
  formData.value.orderNo = order.no
  formData.value.supplierId = order.supplierId
  formData.value.accountId = order.accountId || formData.value.accountId
  formData.value.discountPercent = order.discountPercent || 0
  formData.value.remark = order.remark
  formData.value.fileUrl = order.fileUrl
  formData.value.items = (order.items || []).map((item) => {
    const inCount = toNumber(item.inCount)
    const returnCount = toNumber(item.returnCount)
    return {
      ...item,
      id: undefined,
      orderItemId: item.id,
      inCount,
      returnCount,
      count: roundCount(inCount - returnCount),
    }
  }).filter(item => toNumber(item.count) > 0)
  refreshAmount()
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
      await updatePurchaseReturn(formData.value as ErpPurchaseReturnSaveReqVO)
      toast.success('修改成功')
    } else {
      await createPurchaseReturn(formData.value as ErpPurchaseReturnSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('erp:purchase-return:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

watch(() => [formData.value.items, formData.value.discountPercent, formData.value.otherPrice], refreshAmount, { deep: true })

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

    <!-- 表单 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-cell title="退货单号" :value="formData.no || '保存时自动生成'" />
          <wd-form-item title="退货时间" title-width="220rpx" prop="returnTime" is-link :value="formatDate(formData.returnTime)" placeholder="请选择退货时间" @click="dateVisible.returnTime = true" />
          <wd-datetime-picker v-model="formData.returnTime" v-model:visible="dateVisible.returnTime" title="请选择退货时间" type="date" />
          <wd-cell title="关联订单" :value="formData.orderNo || '请选择可退货采购订单'" is-link @click="openOrderSelector" />
          <SupplierFormPicker v-model="formData.supplierId" prop="supplierId" placeholder="选择采购订单后回填" disabled />
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="500" show-word-limit clearable />
          </wd-form-item>
          <wd-form-item title="附件" title-width="220rpx" prop="fileUrl">
            <yd-upload-file v-model="formData.fileUrl" />
          </wd-form-item>
        </wd-cell-group>

        <!-- 退货明细 -->
        <view class="flex items-center justify-between px-24rpx py-16rpx">
          <text class="text-28rpx text-[#333] font-semibold">退货产品清单</text>
        </view>
        <view class="px-24rpx">
          <ReturnItemForm ref="itemEditorRef" v-model="formData.items" :warehouse-options="warehouseOptions" />
        </view>

        <!-- 结算信息 -->
        <view class="flex items-center justify-between px-24rpx py-16rpx">
          <text class="text-28rpx text-[#333] font-semibold">结算信息</text>
        </view>
        <wd-cell-group border>
          <wd-form-item title="优惠率(%)" title-width="220rpx" prop="discountPercent" center>
            <wd-input-number v-model="formData.discountPercent" :min="0" :precision="2" />
          </wd-form-item>
          <wd-cell title="退款优惠" :value="formatYuan(formData.discountPrice)" />
          <wd-cell title="优惠后金额" :value="formatYuan(preOtherPrice)" />
          <wd-form-item title="其它费用" title-width="220rpx" prop="otherPrice" center>
            <wd-input-number v-model="formData.otherPrice" :min="0" :precision="2" />
          </wd-form-item>
          <AccountFormPicker v-model="formData.accountId" label="结算账户" label-width="220rpx" prop="accountId" placeholder="请选择结算账户" :auto-select="props.id == null" />
          <wd-cell title="应退金额" :value="formatYuan(formData.totalPrice)" />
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
    <PurchaseOrderReturnPicker ref="orderSelectorRef" @success="handlePurchaseOrderChange" />
  </view>
</template>
