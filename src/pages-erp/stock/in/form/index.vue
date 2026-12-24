<!-- 其它入库新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { ErpProductRespVO } from '@/api/erp/product/product'
import type { ErpStockInRespVO, ErpStockInSaveReqVO } from '@/api/erp/stock/in'
import type { ErpWarehouseRespVO } from '@/api/erp/stock/warehouse'

import { computed, onMounted, reactive, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleProductList } from '@/api/erp/product/product'
import { createStockIn, getStockIn, updateStockIn } from '@/api/erp/stock/in'
import { getSimpleWarehouseList } from '@/api/erp/stock/warehouse'
import SupplierFormPicker from '@/pages-erp/purchase/supplier/components/supplier-form-picker.vue'
import { roundCount, roundPrice } from '@/pages-erp/utils'
import { delay, navigateBackPlus } from '@/utils'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils/id'
import { buildStatusOptions } from '@/utils/format'
import { formatCount, formatYuan, toNumber } from '@/utils/number'
import { createFormSchema } from '@/utils/wot'

import InItemForm from './modules/in-item-form.vue'

/** 表单数据：提交字段 + 页面展示/汇总字段，明细含前端计算字段，提交时按 ErpStockInSaveReqVO 发送 */
type StockInFormData = Omit<ErpStockInSaveReqVO, 'items'> & Record<string, any> & { items: Record<string, any>[] }

const props = defineProps<{ id?: number | string }>()
definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}其它入库`)
const formLoading = ref(false)
const formData = ref<StockInFormData>({
  id: undefined,
  no: undefined,
  supplierId: undefined,
  inTime: Date.now(),
  remark: undefined,
  fileUrl: '',
  totalCount: 0,
  totalPrice: 0,
  items: [],
})
const formRef = ref<FormInstance>()
const itemEditorRef = ref<InstanceType<typeof InItemForm>>()
const productOptions = ref<ErpProductRespVO[]>([])
const warehouseOptions = ref<ErpWarehouseRespVO[]>([])
const dateVisible = reactive({
  inTime: false,
})
const formSchema = createFormSchema({
  inTime: [{ required: true, message: '入库时间不能为空' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-erp/stock/in/index')
}

/** 刷新入库金额 */
function refreshAmount() {
  const items = Array.isArray(formData.value.items) ? formData.value.items : []
  const totalCount = items.reduce((sum, item) => sum + toNumber(item.count), 0)
  const totalPrice = items.reduce((sum, item) => sum + toNumber(item.totalPrice), 0)
  formData.value.totalCount = roundCount(totalCount)
  formData.value.totalPrice = roundPrice(totalPrice)
}

/** 加载产品和仓库选项 */
async function loadOptions() {
  const [products, warehouses] = await Promise.all([
    getSimpleProductList(),
    getSimpleWarehouseList(),
  ])
  productOptions.value = buildStatusOptions(products || [])
  warehouseOptions.value = buildStatusOptions(warehouses || [])
}

/** 加载其它入库详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  let data: ErpStockInRespVO | null
  try {
    toast.loading('加载中...')
    data = await getStockIn(id)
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
      await updateStockIn(formData.value as ErpStockInSaveReqVO)
      toast.success('修改成功')
    } else {
      await createStockIn(formData.value as ErpStockInSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('erp:stock-in:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

watch(() => formData.value.items, refreshAmount, { deep: true })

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
          <wd-cell title="入库单号" :value="formData.no || '保存时自动生成'" />
          <wd-form-item title="入库时间" title-width="220rpx" prop="inTime" is-link :value="formatDate(formData.inTime)" placeholder="请选择入库时间" @click="dateVisible.inTime = true" />
          <wd-datetime-picker v-model="formData.inTime" v-model:visible="dateVisible.inTime" title="请选择入库时间" type="date" />
          <SupplierFormPicker v-model="formData.supplierId" />
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="500" show-word-limit clearable />
          </wd-form-item>
          <wd-form-item title="附件" title-width="220rpx" prop="fileUrl">
            <yd-upload-file v-model="formData.fileUrl" />
          </wd-form-item>
        </wd-cell-group>

        <!-- 入库明细 -->
        <view class="flex items-center justify-between px-24rpx py-16rpx">
          <text class="text-28rpx text-[#333] font-semibold">入库产品清单</text>
          <wd-button size="small" type="primary" variant="plain" @click="itemEditorRef?.handleAdd()">
            添加
          </wd-button>
        </view>
        <view class="px-24rpx">
          <InItemForm ref="itemEditorRef" v-model="formData.items" :product-options="productOptions" :warehouse-options="warehouseOptions" />
        </view>

        <!-- 合计信息 -->
        <view class="flex items-center justify-between px-24rpx py-16rpx">
          <text class="text-28rpx text-[#333] font-semibold">合计信息</text>
        </view>
        <wd-cell-group border>
          <wd-cell title="合计数量" :value="formatCount(formData.totalCount)" />
          <wd-cell title="合计金额" :value="formatYuan(formData.totalPrice)" />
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
