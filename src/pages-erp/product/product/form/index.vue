<!-- 产品新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { ErpProductCategoryRespVO } from '@/api/erp/product/category'
import type { ProductSaveReqVO } from '@/api/erp/product/product'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleProductCategoryList } from '@/api/erp/product/category'
import { createProduct, getProduct, updateProduct } from '@/api/erp/product/product'
import ProductUnitFormPicker from '@/pages-erp/product/unit/components/product-unit-form-picker.vue'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { toOptionalNumber } from '@/utils/number'
import { buildStatusOptions } from '@/utils/format'
import { handleTree } from '@/utils/tree'
import { createFormSchema } from '@/utils/wot'

/** 产品分类树节点（前端构造的 children） */
type ProductCategoryNode = ErpProductCategoryRespVO & { children?: ProductCategoryNode[] }

const props = defineProps<{ id?: number }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}产品`)
const formLoading = ref(false)
const formData = ref<ProductSaveReqVO>({
  id: undefined,
  name: '',
  barCode: '',
  categoryId: undefined,
  unitId: undefined,
  status: CommonStatusEnum.ENABLE,
  standard: '',
  remark: '',
  expiryDay: undefined,
  weight: undefined,
  purchasePrice: undefined,
  salePrice: undefined,
  minPrice: undefined,
})
const formRef = ref<FormInstance>()
const categoryTree = ref<ProductCategoryNode[]>([])
const formSchema = createFormSchema({
  name: [{ required: true, message: '产品名称不能为空' }],
  barCode: [{ required: true, message: '产品条码不能为空' }],
  categoryId: [{ required: true, message: '产品分类不能为空' }],
  unitId: [{ required: true, message: '单位不能为空' }],
  status: [{ required: true, message: '产品状态不能为空' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-erp/product/product/index')
}

/** 加载基础选项 */
async function loadOptions() {
  categoryTree.value = handleTree(buildStatusOptions(await getSimpleProductCategoryList()))
}

/** 加载产品详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    toast.loading('加载中...')
    formData.value = await getProduct(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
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
    if (formData.value.id) {
      await updateProduct(formData.value)
      toast.success('修改成功')
    } else {
      await createProduct(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('erp:product:reload')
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
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="名称" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入名称" clearable />
          </wd-form-item>
          <wd-form-item title="条码" title-width="220rpx" prop="barCode">
            <wd-input v-model="formData.barCode" placeholder="请输入条码" clearable />
          </wd-form-item>
          <yd-tree-select
            v-model="formData.categoryId"
            :data="categoryTree"
            label="分类"
            prop="categoryId"
            label-width="220rpx"
            placeholder="请选择分类"
          />
          <ProductUnitFormPicker
            v-model="formData.unitId"
            prop="unitId"
          />
          <wd-form-item title="状态" title-width="220rpx" prop="status" center>
            <wd-switch
              v-model="formData.status"
              :active-value="CommonStatusEnum.ENABLE"
              :inactive-value="CommonStatusEnum.DISABLE"
            />
          </wd-form-item>
          <wd-form-item title="规格" title-width="220rpx" prop="standard">
            <wd-input v-model="formData.standard" placeholder="请输入规格" clearable />
          </wd-form-item>
          <wd-form-item title="保质期天数" title-width="220rpx" prop="expiryDay" center>
            <wd-input-number
              :model-value="formData.expiryDay ?? ''"
              allow-null
              :min="0"
              :precision="0"
              @update:model-value="value => formData.expiryDay = toOptionalNumber(value)"
            />
          </wd-form-item>
          <wd-form-item title="重量(kg)" title-width="220rpx" prop="weight" center>
            <wd-input-number
              :model-value="formData.weight ?? ''"
              allow-null
              :min="0"
              :precision="2"
              @update:model-value="value => formData.weight = toOptionalNumber(value)"
            />
          </wd-form-item>
          <wd-form-item title="采购价格" title-width="220rpx" prop="purchasePrice" center>
            <wd-input-number
              :model-value="formData.purchasePrice ?? ''"
              allow-null
              :min="0"
              :precision="2"
              @update:model-value="value => formData.purchasePrice = toOptionalNumber(value)"
            />
          </wd-form-item>
          <wd-form-item title="销售价格" title-width="220rpx" prop="salePrice" center>
            <wd-input-number
              :model-value="formData.salePrice ?? ''"
              allow-null
              :min="0"
              :precision="2"
              @update:model-value="value => formData.salePrice = toOptionalNumber(value)"
            />
          </wd-form-item>
          <wd-form-item title="最低价格" title-width="220rpx" prop="minPrice" center>
            <wd-input-number
              :model-value="formData.minPrice ?? ''"
              allow-null
              :min="0"
              :precision="2"
              @update:model-value="value => formData.minPrice = toOptionalNumber(value)"
            />
          </wd-form-item>
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea
              v-model="formData.remark"
              placeholder="请输入备注"
              :maxlength="500"
              show-word-limit
              clearable
            />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>

      <!-- 底部留白：避免内容被固定操作栏遮挡 -->
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button
        type="primary"
        block
        :loading="formLoading"
        @click="handleSubmit"
      >
        保存
      </wd-button>
    </view>
  </view>
</template>
