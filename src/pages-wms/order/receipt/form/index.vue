<!-- 入库单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { WmsItemSkuRespVO } from '@/api/wms/md/item/sku'
import type { WmsReceiptOrderDetailSaveReqVO, WmsReceiptOrderRespVO, WmsReceiptOrderSaveReqVO } from '@/api/wms/order/receipt'
import type { WmsReceiptOrderDetailRespVO } from '@/api/wms/order/receipt/detail'
import type { InputNumberValue } from '@/pages-wms/utils'

import { computed, onMounted, reactive, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createReceiptOrder, getReceiptOrder, updateReceiptOrder } from '@/api/wms/order/receipt'
import WarehouseFormPicker from '@/components/wms-select/warehouse-form-picker.vue'
import ItemSkuPicker from '@/pages-wms/md/item/components/item-sku-picker.vue'
import MerchantFormPicker from '@/pages-wms/md/merchant/components/merchant-form-picker.vue'
import {
  dividePrice,
  generateOrderNo,
  multiplyPrice,
  PRICE_PRECISION,
  QUANTITY_PRECISION,
} from '@/pages-wms/utils'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, WmsOrderStatusEnum, WmsOrderUpdateStatusList } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils/id'
import { toOptionalNumber } from '@/utils/number'
import { createFormSchema } from '@/utils/wot'

type DetailNumberKey = 'quantity' | 'price' | 'totalPrice'
type ReceiptOrderFormDetail = Omit<Partial<WmsReceiptOrderDetailSaveReqVO & Pick<WmsReceiptOrderDetailRespVO, 'itemId' | 'itemCode' | 'itemName' | 'unit' | 'skuCode' | 'skuName'>>, DetailNumberKey> & Record<DetailNumberKey, InputNumberValue>
type ReceiptOrderFormData = Omit<Partial<WmsReceiptOrderSaveReqVO & Pick<WmsReceiptOrderRespVO, 'status' | 'totalQuantity' | 'totalPrice'>>, 'details'> & { details?: ReceiptOrderFormDetail[] }

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}入库单`)
const formLoading = ref(false)
const pickerVisible = reactive({
  orderTime: false,
})
const formData = ref<ReceiptOrderFormData>({
  id: undefined,
  no: generateOrderNo('RK'),
  type: undefined,
  orderTime: undefined,
  status: props.id == null ? WmsOrderStatusEnum.PREPARE : undefined,
  bizOrderNo: '',
  merchantId: undefined,
  warehouseId: undefined,
  remark: '',
  details: [],
})
const canSave = computed(() => props.id == null || (
  formData.value.status !== undefined && WmsOrderUpdateStatusList.includes(formData.value.status)
)) // 仅草稿单据可保存
const formSchema = createFormSchema({
  no: [{ required: true, message: '入库单号不能为空' }],
  type: [{ required: true, message: '入库类型不能为空' }],
  orderTime: [{ required: true, message: '单据日期不能为空' }],
  warehouseId: [{ required: true, message: '仓库不能为空' }],
})
const formRef = ref<FormInstance>()
const skuPickerRef = ref<InstanceType<typeof ItemSkuPicker>>() // 商品选择器引用

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-wms/order/receipt/index')
}

/** 加载入库单详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const order = await getReceiptOrder(id)
    if (!order) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    formData.value = {
      ...order,
      details: normalizeDetails(order.details || []),
    }
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 构建入库明细 */
function buildDetail(sku: WmsItemSkuRespVO): ReceiptOrderFormDetail {
  return {
    id: undefined,
    itemId: sku.itemId,
    itemCode: sku.itemCode,
    itemName: sku.itemName,
    unit: sku.unit,
    skuId: sku.id,
    skuCode: sku.code,
    skuName: sku.name,
    quantity: '',
    price: '',
    totalPrice: '',
  }
}

/** 规范明细金额 */
function normalizeDetails(details: WmsReceiptOrderDetailRespVO[]): ReceiptOrderFormDetail[] {
  return details.map(detail => ({
    ...detail,
    quantity: detail.quantity ?? '',
    price: detail.price ?? '',
    totalPrice: detail.totalPrice ?? multiplyPrice(detail.quantity, detail.price) ?? '',
  }))
}

/** 添加入库单明细 */
function handleDetailAdd() {
  skuPickerRef.value?.open(getSelectedSkuIds())
}

/** 选择商品 SKU */
function handleSelectSku(skus: WmsItemSkuRespVO[]) {
  const selectedSkuIds = new Set(getSelectedSkuIds())
  formData.value.details = formData.value.details || []
  skus.forEach((sku) => {
    if (!sku.id || selectedSkuIds.has(sku.id)) {
      return
    }
    formData.value.details!.push(buildDetail(sku))
    selectedSkuIds.add(sku.id)
  })
}

/** 获取已选 SKU */
function getSelectedSkuIds() {
  return (formData.value.details || [])
    .map(detail => detail.skuId)
    .filter((id): id is number => !!id)
}

/** 移除入库单明细 */
function handleDetailRemove(index: number) {
  formData.value.details?.splice(index, 1)
}

/** 明细数量变化 */
function handleDetailQuantityChange(detail: ReceiptOrderFormDetail) {
  if (toOptionalNumber(detail.price) !== undefined) {
    detail.totalPrice = multiplyPrice(detail.quantity, detail.price)
    return
  }
  detail.price = dividePrice(detail.totalPrice, detail.quantity)
}

/** 明细单价变化 */
function handleDetailPriceChange(detail: ReceiptOrderFormDetail) {
  detail.totalPrice = multiplyPrice(detail.quantity, detail.price)
}

/** 明细金额变化 */
function handleDetailTotalPriceChange(detail: ReceiptOrderFormDetail) {
  detail.price = dividePrice(detail.totalPrice, detail.quantity)
}

/** 校验明细 */
function validateDetails() {
  const details = formData.value.details || []
  for (let i = 0; i < details.length; i++) {
    const detail = details[i]
    const quantity = toOptionalNumber(detail.quantity)
    if (!quantity || quantity <= 0) {
      toast.error(`第 ${i + 1} 行明细入库数量必须大于 0`)
      return false
    }
  }
  return true
}

/** 构建提交数据 */
function buildSubmitData(): WmsReceiptOrderSaveReqVO {
  const { totalQuantity: _totalQuantity, totalPrice: _totalPrice, details, ...order } = formData.value
  return {
    ...order,
    details: (details || []).map(detail => ({
      ...detail,
      quantity: toOptionalNumber(detail.quantity),
      price: toOptionalNumber(detail.price),
      totalPrice: toOptionalNumber(detail.totalPrice),
    })),
  } as WmsReceiptOrderSaveReqVO
}

/** 提交表单 */
async function handleSubmit() {
  if (!canSave.value) {
    toast.error('当前单据状态不可编辑')
    return
  }
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid || !validateDetails()) {
    return
  }

  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateReceiptOrder(buildSubmitData())
      toast.success('修改成功')
    } else {
      await createReceiptOrder(buildSubmitData())
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('wms:receipt-order:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container pb-120rpx">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border title="单据信息">
          <wd-form-item title="入库单号" title-width="180rpx" prop="no">
            <wd-input v-model="formData.no" :maxlength="64" clearable placeholder="请输入入库单号" />
          </wd-form-item>
          <yd-form-picker
            v-model="formData.type"
            label="入库类型"
            label-width="180rpx"
            prop="type"
            :dict-type="DICT_TYPE.WMS_RECEIPT_ORDER_TYPE"
            placeholder="请选择入库类型"
          />
          <WarehouseFormPicker v-model="formData.warehouseId" prop="warehouseId" />
          <wd-form-item
            title="单据日期"
            title-width="180rpx"
            prop="orderTime"
            is-link
            :value="formatDate(formData.orderTime)"
            placeholder="请选择单据日期"
            @click="pickerVisible.orderTime = true"
          />
          <wd-datetime-picker
            v-model:visible="pickerVisible.orderTime"
            :model-value="formData.orderTime ?? ''"
            title="请选择单据日期"
            type="date"
            @update:model-value="formData.orderTime = $event === '' ? undefined : $event"
          />
          <MerchantFormPicker
            v-model="formData.merchantId"
            label="供应商"
            prop="merchantId"
            placeholder="请选择供应商"
            supplier
          />
          <wd-form-item title="业务单号" title-width="180rpx">
            <wd-input v-model="formData.bizOrderNo" :maxlength="64" clearable placeholder="请输入业务单号" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="180rpx">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="255" clearable />
          </wd-form-item>
        </wd-cell-group>

        <view class="mx-24rpx mb-16rpx mt-24rpx flex items-center justify-between">
          <text class="text-30rpx text-[#333] font-semibold">入库明细</text>
          <wd-button size="small" type="primary" @click="handleDetailAdd">
            添加商品
          </wd-button>
        </view>
        <view
          v-for="(detail, index) in formData.details"
          :key="detail.skuId || index"
          class="mx-24rpx mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
        >
          <view class="flex items-center justify-between border-b border-b-[#f5f5f5] px-24rpx py-20rpx">
            <view>
              <view class="text-28rpx text-[#333] font-semibold">
                {{ detail.itemName }}
              </view>
              <view class="mt-4rpx text-24rpx text-[#999]">
                {{ detail.skuName }}
              </view>
            </view>
            <wd-button size="small" type="danger" @click="handleDetailRemove(index)">
              删除
            </wd-button>
          </view>
          <wd-cell-group border>
            <wd-form-item title="数量" title-width="160rpx">
              <wd-input-number v-model="detail.quantity" :min="0" :precision="QUANTITY_PRECISION" allow-null @change="handleDetailQuantityChange(detail)" />
            </wd-form-item>
            <wd-form-item title="单价" title-width="160rpx">
              <wd-input-number v-model="detail.price" :min="0" :precision="PRICE_PRECISION" allow-null @change="handleDetailPriceChange(detail)" />
            </wd-form-item>
            <wd-form-item title="金额" title-width="160rpx">
              <wd-input-number v-model="detail.totalPrice" :min="0" :precision="PRICE_PRECISION" allow-null @change="handleDetailTotalPriceChange(detail)" />
            </wd-form-item>
            <wd-cell title="单位" :value="detail.unit" />
          </wd-cell-group>
        </view>
        <view v-if="!formData.details?.length" class="mx-24rpx rounded-12rpx bg-white py-48rpx text-center text-26rpx text-[#999]">
          暂无入库明细
        </view>
      </wd-form>
    </view>

    <!-- 商品选择器 -->
    <ItemSkuPicker ref="skuPickerRef" @change="handleSelectSku" />

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button v-if="canSave" type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
