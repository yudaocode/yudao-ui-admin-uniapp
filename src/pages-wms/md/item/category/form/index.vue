<!-- 商品分类新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { WmsItemCategorySaveReqVO } from '@/api/wms/md/item/category'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createItemCategory, getItemCategory, updateItemCategory } from '@/api/wms/md/item/category'
import { getIntDictOptions } from '@/hooks/useDict'
import ItemCategoryFormPicker from '@/pages-wms/md/item/category/components/item-category-form-picker.vue'
import { generateWmsCode } from '@/pages-wms/utils'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: number | any
  parentId?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}商品分类`)
const formLoading = ref(false)
const formData = ref<WmsItemCategorySaveReqVO>({
  id: undefined,
  parentId: props.parentId ? parseId(props.parentId) as number : 0,
  code: '',
  name: '',
  sort: 0,
  status: CommonStatusEnum.ENABLE,
})
const formSchema = createFormSchema({
  parentId: [{ required: true, message: '上级分类不能为空' }],
  code: [{ required: true, message: '分类编号不能为空' }],
  name: [{ required: true, message: '分类名称不能为空' }, { max: 30, message: '分类名称长度不能超过 30 个字符' }],
  sort: [{ required: true, message: '显示排序不能为空' }],
  status: [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-wms/md/item/category/index')
}

/** 加载商品分类详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getItemCategory(id)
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
      await updateItemCategory(formData.value)
      toast.success('修改成功')
    } else {
      await createItemCategory(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('wms:item-category:reload')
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
          <ItemCategoryFormPicker
            v-model="formData.parentId"
            label="上级分类"
            prop="parentId"
            show-root
          />
          <wd-form-item title="分类编号" title-width="180rpx" prop="code">
            <view class="flex items-center gap-12rpx">
              <wd-input v-model="formData.code" class="flex-1" :maxlength="20" clearable placeholder="请输入分类编号" />
              <wd-button size="small" @click="formData.code = generateWmsCode('C')">
                生成
              </wd-button>
            </view>
          </wd-form-item>
          <wd-form-item title="分类名称" title-width="180rpx" prop="name">
            <wd-input v-model="formData.name" clearable placeholder="请输入分类名称" />
          </wd-form-item>
          <wd-form-item title="显示排序" title-width="180rpx" prop="sort" center>
            <wd-input-number v-model="formData.sort" :min="0" />
          </wd-form-item>
          <wd-form-item title="状态" title-width="180rpx" prop="status" center>
            <wd-radio-group v-model="formData.status" type="button">
              <wd-radio
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </wd-radio>
            </wd-radio-group>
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
