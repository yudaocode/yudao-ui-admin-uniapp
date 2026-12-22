<!-- 商品属性值新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { ProductPropertyValueSaveReqVO } from '@/api/mall/product/property'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { parseId } from '@/utils/id'
import { createPropertyValue, getPropertyValue, updatePropertyValue } from '@/api/mall/product/property'
import { delay, navigateBackPlus } from '@/utils'
import { createFormSchema } from '@/utils/wot'

import PropertyFormPicker from '../../components/property-form-picker.vue'

const props = defineProps<{
  id?: number | any
  propertyId?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}属性值`)
const formLoading = ref(false)
const lockedPropertyId = props.propertyId != null && props.propertyId !== '' ? parseId(props.propertyId) : undefined // 从属性列表新增进入时，经路由透传并锁定，不允许自由选择
const propertyLocked = computed(() => !!props.id || lockedPropertyId != null) // 编辑时不能改所属属性，已引用该值的 SKU 不会随之迁移
const formData = ref<Partial<ProductPropertyValueSaveReqVO>>({
  id: undefined,
  propertyId: lockedPropertyId,
  name: '',
  remark: '',
})
const formSchema = createFormSchema({
  propertyId: [{ required: true, message: '所属属性不能为空' }],
  name: [{ required: true, message: '属性值不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/product/property/value/index')
}

/** 加载详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getPropertyValue(id)
    if (!data) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    formData.value = data
  } catch (error) {
    handleBack()
    throw error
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
    const data = { ...formData.value } as ProductPropertyValueSaveReqVO
    if (formData.value.id) {
      await updatePropertyValue(data as ProductPropertyValueSaveReqVO)
      toast.success('修改成功')
    } else {
      await createPropertyValue(data as ProductPropertyValueSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mall:product-property-value:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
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
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <PropertyFormPicker v-model="formData.propertyId" prop="propertyId" :disabled="propertyLocked" />
          <wd-form-item title="属性值" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" clearable placeholder="请输入属性值" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea v-model="formData.remark" clearable :maxlength="500" placeholder="请输入备注" />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
    </view>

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
