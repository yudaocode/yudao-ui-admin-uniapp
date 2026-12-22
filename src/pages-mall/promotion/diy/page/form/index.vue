<!-- 装修页面新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { DiyPagePropertyRespVO } from '@/api/mall/promotion/diy/page'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { parseId } from '@/utils/id'
import { createDiyPage, getDiyPage, getDiyPageProperty, updateDiyPage, updateDiyPageProperty } from '@/api/mall/promotion/diy/page'
import { delay, navigateBackPlus } from '@/utils'
import { formatJson } from '@/utils/format'
import { createFormSchema } from '@/utils/wot'

interface DiyPageFormData {
  id?: number
  templateId?: number
  name?: string
  remark?: string
  previewPicUrls?: string[]
  property?: string // 装修属性 JSON 文本（编辑时维护）
}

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
const isEdit = computed(() => !!props.id)
const title = computed(() => `${props.id ? '编辑' : '新增'}装修页面`)
const formLoading = ref(false)
const formData = ref<DiyPageFormData>({
  id: undefined,
  templateId: undefined,
  name: '',
  remark: '',
  previewPicUrls: [],
  property: '{}',
})
const formSchema = createFormSchema({
  name: [{ required: true, message: '页面名称不能为空' }],
  property: [{ validator: validateProperty }], // 装修属性仅编辑时显示，需为合法 JSON
})
const formRef = ref<FormInstance>()

/** 校验装修属性 JSON */
function validateProperty(value: string) {
  if (!isEdit.value || !value?.trim()) {
    return Promise.resolve()
  }
  try {
    JSON.parse(value)
    return Promise.resolve()
  } catch {
    return Promise.reject(new Error('装修属性需为合法 JSON'))
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/diy/page/index')
}

/** 加载装修页面详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const detail = await getDiyPage(id)
    if (!detail) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    const property = await getDiyPageProperty(id)
    formData.value = {
      id: id as number,
      templateId: detail.templateId,
      name: detail.name,
      remark: detail.remark,
      previewPicUrls: detail.previewPicUrls || [],
      property: formatJson(property.property ?? (detail as Partial<DiyPagePropertyRespVO>).property, '{}'),
    }
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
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
    const baseData = {
      id: formData.value.id,
      templateId: formData.value.templateId,
      name: formData.value.name,
      remark: formData.value.remark,
      previewPicUrls: formData.value.previewPicUrls || [],
    }
    if (formData.value.id) {
      await updateDiyPage(baseData)
      // 装修属性走独立接口更新
      await updateDiyPageProperty({
        id: formData.value.id,
        property: formData.value.property?.trim() || '{}',
      })
      toast.success('修改成功')
    } else {
      await createDiyPage(baseData)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-diy-page:reload')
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
    <scroll-view class="min-h-0 flex-1" scroll-y>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="页面名称" title-width="200rpx" prop="name">
            <wd-input v-model="formData.name" clearable placeholder="请输入页面名称" />
          </wd-form-item>
          <wd-form-item title="模板编号" title-width="200rpx" prop="templateId" center>
            <wd-input-number v-model="formData.templateId" :min="0" />
          </wd-form-item>
          <wd-form-item title="预览图" title-width="200rpx" prop="previewPicUrls">
            <yd-upload-imgs v-model="formData.previewPicUrls" :max-number="9" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="200rpx" prop="remark">
            <wd-textarea v-model="formData.remark" clearable :maxlength="500" placeholder="请输入备注" />
          </wd-form-item>
          <wd-form-item v-if="isEdit" title="装修属性" title-width="200rpx" prop="property">
            <wd-textarea
              v-model="formData.property"
              clearable
              placeholder="请输入装修属性 JSON"
            />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>

      <!-- 装修属性说明 -->
      <view class="px-24rpx py-18rpx text-24rpx text-[#999]">
        移动端仅维护页面基础信息与 JSON 装修属性，可视化拖拽装修请前往 PC 端。
      </view>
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
