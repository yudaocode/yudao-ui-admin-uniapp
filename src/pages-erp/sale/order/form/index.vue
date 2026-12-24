<!-- 销售订单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { ErpProductRespVO } from '@/api/erp/product/product'
import type { ErpSaleOrderRespVO, ErpSaleOrderSaveReqVO } from '@/api/erp/sale/order'

import { computed, onMounted, reactive, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleProductList } from '@/api/erp/product/product'
import { createSaleOrder, getSaleOrder, updateSaleOrder } from '@/api/erp/sale/order'
import UserFormPicker from '@/components/system-select/user-form-picker.vue'
import AccountFormPicker from '@/pages-erp/finance/account/components/account-form-picker.vue'
import CustomerFormPicker from '@/pages-erp/sale/customer/components/customer-form-picker.vue'
import { calculatePercentPrice, roundCount, roundPrice } from '@/pages-erp/utils'
import { delay, navigateBackPlus } from '@/utils'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils/id'
import { buildStatusOptions } from '@/utils/format'
import { formatYuan, toNumber } from '@/utils/number'
import { createFormSchema } from '@/utils/wot'

import OrderItemForm from './modules/order-item-form.vue'

/** 表单数据：提交字段 + 页面展示/汇总字段，明细含前端计算字段，提交时按 ErpSaleOrderSaveReqVO 发送 */
type SaleOrderFormData = Omit<ErpSaleOrderSaveReqVO, 'items'> & Record<string, any> & { items: Record<string, any>[] }

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}销售订单`)
const formLoading = ref(false)
const formData = ref<SaleOrderFormData>({
  id: undefined,
  no: undefined,
  customerId: undefined,
  accountId: undefined,
  saleUserId: undefined,
  orderTime: Date.now(),
  remark: undefined,
  fileUrl: '',
  discountPercent: 0,
  discountPrice: 0,
  totalPrice: 0,
  depositPrice: 0,
  items: [],
})
const formRef = ref<FormInstance>()
const itemEditorRef = ref<InstanceType<typeof OrderItemForm>>()
const productOptions = ref<ErpProductRespVO[]>([])
const dateVisible = reactive({
  orderTime: false,
})
const formSchema = createFormSchema({
  customerId: [{ required: true, message: '客户不能为空' }],
  orderTime: [{ required: true, message: '订单时间不能为空' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-erp/sale/order/index')
}

/** 刷新订单金额 */
function refreshOrderAmount() {
  const items = Array.isArray(formData.value.items) ? formData.value.items : []
  const totalCount = items.reduce((sum, item) => sum + toNumber(item.count), 0)
  const totalPrice = items.reduce((sum, item) => sum + toNumber(item.totalPrice), 0)
  const discountPrice = calculatePercentPrice(totalPrice, formData.value.discountPercent) ?? 0
  formData.value.totalCount = roundCount(totalCount)
  formData.value.discountPrice = discountPrice
  formData.value.totalPrice = roundPrice(totalPrice - discountPrice)
}

/** 加载产品选项 */
async function loadOptions() {
  const products = await getSimpleProductList()
  productOptions.value = buildStatusOptions(products || [])
}

/** 加载销售订单详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  formData.value.id = id
  let data: ErpSaleOrderRespVO | null
  try {
    toast.loading('加载中...')
    data = await getSaleOrder(id)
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
  formData.value = data
  refreshOrderAmount()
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

  refreshOrderAmount()
  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateSaleOrder(formData.value as ErpSaleOrderSaveReqVO)
      toast.success('修改成功')
    } else {
      await createSaleOrder(formData.value as ErpSaleOrderSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('erp:sale-order:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

watch(() => [formData.value.items, formData.value.discountPercent], refreshOrderAmount, { deep: true })

/** 初始化 */
onMounted(async () => {
  await loadOptions()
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
          <wd-cell title="订单单号" :value="formData.no || '保存时自动生成'" />
          <wd-form-item
            title="订单时间"
            title-width="220rpx"
            prop="orderTime"
            is-link
            :value="formatDate(formData.orderTime)"
            placeholder="请选择订单时间"
            @click="dateVisible.orderTime = true"
          />
          <wd-datetime-picker
            v-model="formData.orderTime"
            v-model:visible="dateVisible.orderTime"
            title="请选择订单时间"
            type="date"
          />
          <CustomerFormPicker v-model="formData.customerId" prop="customerId" />
          <UserFormPicker v-model="formData.saleUserId" label="销售人员" label-width="220rpx" placeholder="请选择销售人员" />
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="500" show-word-limit clearable />
          </wd-form-item>
          <wd-form-item title="附件" title-width="220rpx" prop="fileUrl">
            <yd-upload-file v-model="formData.fileUrl" />
          </wd-form-item>
        </wd-cell-group>

        <!-- 产品明细 -->
        <view class="flex items-center justify-between px-24rpx py-16rpx">
          <text class="text-28rpx text-[#333] font-semibold">订单产品清单</text>
          <wd-button size="small" type="primary" variant="plain" @click="itemEditorRef?.handleAdd()">
            添加
          </wd-button>
        </view>
        <view class="px-24rpx">
          <OrderItemForm
            ref="itemEditorRef"
            v-model="formData.items"
            :product-options="productOptions"
          />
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
          <wd-cell title="优惠后金额" :value="formatYuan(formData.totalPrice)" />
          <AccountFormPicker v-model="formData.accountId" label="结算账户" label-width="220rpx" placeholder="请选择结算账户" :auto-select="props.id == null" />
          <wd-form-item title="收取订金" title-width="220rpx" prop="depositPrice" center>
            <wd-input-number v-model="formData.depositPrice" :min="0" :precision="2" />
          </wd-form-item>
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
