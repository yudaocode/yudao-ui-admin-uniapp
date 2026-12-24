<!-- 销售出库新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { ErpSaleOrderRespVO } from '@/api/erp/sale/order'
import type { ErpSaleOutRespVO, ErpSaleOutSaveReqVO } from '@/api/erp/sale/out'
import type { ErpWarehouseRespVO } from '@/api/erp/stock/warehouse'

import { computed, onMounted, reactive, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createSaleOut, getSaleOut, updateSaleOut } from '@/api/erp/sale/out'
import { getSimpleWarehouseList } from '@/api/erp/stock/warehouse'
import UserFormPicker from '@/components/system-select/user-form-picker.vue'
import AccountFormPicker from '@/pages-erp/finance/account/components/account-form-picker.vue'
import CustomerFormPicker from '@/pages-erp/sale/customer/components/customer-form-picker.vue'
import { calculatePercentPrice, roundCount, roundPrice } from '@/pages-erp/utils'
import { delay, navigateBackPlus } from '@/utils'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils/id'
import { formatYuan, toNumber } from '@/utils/number'
import { buildStatusOptions } from '@/utils/format'
import { createFormSchema } from '@/utils/wot'

import OutItemForm from './modules/out-item-form.vue'
import SaleOrderOutPicker from './modules/sale-order-out-picker.vue'

/** 表单数据：提交字段 + 页面展示/汇总字段，明细含前端计算字段，提交时按 ErpSaleOutSaveReqVO 发送 */
type SaleOutFormData = Omit<ErpSaleOutSaveReqVO, 'items'> & Record<string, any> & { items: Record<string, any>[] }

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}销售出库`)
const formLoading = ref(false)
const formData = ref<SaleOutFormData>({
  id: undefined,
  no: undefined,
  customerId: undefined,
  accountId: undefined,
  saleUserId: undefined,
  orderId: undefined,
  outTime: Date.now(),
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
const itemEditorRef = ref<InstanceType<typeof OutItemForm>>()
const orderSelectorRef = ref<InstanceType<typeof SaleOrderOutPicker>>()
const warehouseOptions = ref<ErpWarehouseRespVO[]>([])
const dateVisible = reactive({
  outTime: false,
})
const formSchema = createFormSchema({
  orderId: [{ required: true, message: '销售订单不能为空' }],
  customerId: [{ required: true, message: '客户不能为空' }],
  outTime: [{ required: true, message: '出库时间不能为空' }],
  accountId: [{ required: true, message: '结算账户不能为空' }],
})
const preOtherPrice = computed(() => Number(formData.value.totalPrice || 0) - Number(formData.value.otherPrice || 0))

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-erp/sale/out/index')
}

/** 刷新出库金额 */
function refreshAmount() {
  const items = Array.isArray(formData.value.items) ? formData.value.items : []
  const totalCount = items.reduce((sum, item) => sum + toNumber(item.count), 0)
  const totalPrice = items.reduce((sum, item) => sum + toNumber(item.totalPrice), 0)
  const discountPrice = calculatePercentPrice(totalPrice, formData.value.discountPercent) ?? 0
  formData.value.totalCount = roundCount(totalCount)
  formData.value.discountPrice = discountPrice
  formData.value.totalPrice = roundPrice(totalPrice - discountPrice + toNumber(formData.value.otherPrice))
}

/** 加载仓库选项 */
async function loadOptions() {
  const warehouses = await getSimpleWarehouseList()
  warehouseOptions.value = buildStatusOptions(warehouses || [])
}

/** 加载销售出库详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  let data: ErpSaleOutRespVO | null
  try {
    toast.loading('加载中...')
    data = await getSaleOut(id)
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

/** 打开可出库订单选择器 */
function openOrderSelector() {
  orderSelectorRef.value?.open()
}

/** 应用销售订单到出库单 */
function handleSaleOrderChange(order: ErpSaleOrderRespVO) {
  formData.value.orderId = order.id
  formData.value.orderNo = order.no
  formData.value.customerId = order.customerId
  formData.value.accountId = order.accountId || formData.value.accountId
  formData.value.saleUserId = order.saleUserId
  formData.value.discountPercent = order.discountPercent || 0
  formData.value.remark = order.remark
  formData.value.fileUrl = order.fileUrl
  formData.value.items = (order.items || []).map((item) => {
    const totalCount = Number(item.count || 0)
    const outCount = Number(item.outCount || 0)
    return {
      ...item,
      id: undefined,
      orderItemId: item.id,
      totalCount,
      outCount,
      count: roundCount(totalCount - outCount),
    }
  }).filter(item => Number(item.count || 0) > 0)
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
      await updateSaleOut(formData.value as ErpSaleOutSaveReqVO)
      toast.success('修改成功')
    } else {
      await createSaleOut(formData.value as ErpSaleOutSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('erp:sale-out:reload')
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
          <wd-cell title="出库单号" :value="formData.no || '保存时自动生成'" />
          <wd-form-item title="出库时间" title-width="220rpx" prop="outTime" is-link :value="formatDate(formData.outTime)" placeholder="请选择出库时间" @click="dateVisible.outTime = true" />
          <wd-datetime-picker v-model="formData.outTime" v-model:visible="dateVisible.outTime" title="请选择出库时间" type="date" />
          <wd-form-item
            title="关联订单"
            title-width="220rpx"
            prop="orderId"
            is-link
            :value="formData.orderNo || ''"
            placeholder="请选择可出库订单"
            @click="openOrderSelector"
          />
          <CustomerFormPicker v-model="formData.customerId" prop="customerId" disabled />
          <UserFormPicker v-model="formData.saleUserId" label="销售人员" label-width="220rpx" placeholder="请选择销售人员" />
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="500" show-word-limit clearable />
          </wd-form-item>
          <wd-form-item title="附件" title-width="220rpx" prop="fileUrl">
            <yd-upload-file v-model="formData.fileUrl" />
          </wd-form-item>
        </wd-cell-group>

        <!-- 出库明细 -->
        <view class="flex items-center justify-between px-24rpx py-16rpx">
          <text class="text-28rpx text-[#333] font-semibold">出库产品清单</text>
        </view>
        <view class="px-24rpx">
          <OutItemForm ref="itemEditorRef" v-model="formData.items" :warehouse-options="warehouseOptions" />
        </view>

        <!-- 结算信息 -->
        <view class="flex items-center justify-between px-24rpx py-16rpx">
          <text class="text-28rpx text-[#333] font-semibold">结算信息</text>
        </view>
        <wd-cell-group border>
          <wd-form-item title="优惠率(%)" title-width="220rpx" prop="discountPercent" center>
            <wd-input-number v-model="formData.discountPercent" :min="0" :precision="2" />
          </wd-form-item>
          <wd-cell title="收款优惠" :value="formatYuan(formData.discountPrice)" />
          <wd-cell title="优惠后金额" :value="formatYuan(preOtherPrice)" />
          <wd-form-item title="其它费用" title-width="220rpx" prop="otherPrice" center>
            <wd-input-number v-model="formData.otherPrice" :min="0" :precision="2" />
          </wd-form-item>
          <AccountFormPicker v-model="formData.accountId" label="结算账户" label-width="220rpx" prop="accountId" placeholder="请选择结算账户" :auto-select="props.id == null" />
          <wd-cell title="应收金额" :value="formatYuan(formData.totalPrice)" />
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

    <!-- 可出库订单选择器 -->
    <SaleOrderOutPicker ref="orderSelectorRef" @success="handleSaleOrderChange" />
  </view>
</template>
