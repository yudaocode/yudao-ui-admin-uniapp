<!-- 商品品牌新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { WmsItemBrandSaveReqVO } from '@/api/wms/md/item/brand'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createItemBrand, getItemBrand, updateItemBrand } from '@/api/wms/md/item/brand'
import { generateWmsCode } from '@/pages-wms/utils'
import { delay, navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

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
const title = computed(() => `${props.id ? '编辑' : '新增'}商品品牌`)
const formLoading = ref(false)
const formData = ref<WmsItemBrandSaveReqVO>({
  id: undefined,
  code: undefined,
  name: undefined,
})
const formSchema = createFormSchema({
  code: [{ required: true, message: '品牌编号不能为空' }],
  name: [{ required: true, message: '品牌名称不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-wms/md/item/brand/index')
}

/** 加载商品品牌详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getItemBrand(id)
    if (!data) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    formData.value = data as typeof formData.value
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
    if (formData.value.id) {
      await updateItemBrand(formData.value)
      toast.success('修改成功')
    } else {
      await createItemBrand(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('wms:item-brand:reload')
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
          <wd-form-item title="品牌编号" title-width="180rpx" prop="code">
            <view class="flex items-center gap-12rpx">
              <wd-input v-model="formData.code" class="flex-1" :maxlength="20" clearable placeholder="请输入品牌编号" />
              <wd-button size="small" @click="formData.code = generateWmsCode('B')">
                生成
              </wd-button>
            </view>
          </wd-form-item>
          <wd-form-item title="品牌名称" title-width="180rpx" prop="name">
            <wd-input v-model="formData.name" :maxlength="30" clearable placeholder="请输入品牌名称" />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
