<!-- 代码生成表定义编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { CodegenColumnRespVO, CodegenTableRespVO, CodegenTableSaveReqVO } from '@/api/infra/codegen'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getCodegenDetail, updateCodegenTable } from '@/api/infra/codegen'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const formData = ref<Partial<CodegenTableRespVO>>({}) // 表定义（保留全部字段回传）
const columns = ref<CodegenColumnRespVO[]>([]) // 字段定义（原样回传）
const formLoading = ref(false) // 表单加载或提交中
const formSchema = createFormSchema({
  tableComment: [{ required: true, message: '表描述不能为空' }],
  className: [{ required: true, message: '实体类名不能为空' }],
  classComment: [{ required: true, message: '类描述不能为空' }],
  moduleName: [{ required: true, message: '模块名不能为空' }],
  businessName: [{ required: true, message: '业务名不能为空' }],
  author: [{ required: true, message: '作者不能为空' }],
  frontType: [{ required: true, message: '前端类型不能为空' }],
})
const formRef = ref<FormInstance>() // 表单组件引用

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/codegen/index')
}

/** 加载代码生成详情 */
async function getDetail() {
  // 本页只编辑已有的表定义，没有有效编号时返回上一页
  const id = parseId(props.id)
  if (!id) return handleBack()
  formLoading.value = true
  try {
    const data = await getCodegenDetail(id)
    formData.value = data.table
    columns.value = data.columns
  } catch (error) {
    handleBack()
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求
    await updateCodegenTable({ table: formData.value as CodegenTableSaveReqVO, columns: columns.value })
    toast.success('保存成功')
    // 通知列表刷新并返回
    uni.$emit('infra:codegen:reload')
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
      title="编辑代码生成"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="表名称" title-width="200rpx">
            <wd-input v-model="formData.tableName" readonly placeholder="表名称" />
          </wd-form-item>
          <wd-form-item title="表描述" title-width="200rpx" prop="tableComment">
            <wd-input v-model="formData.tableComment" clearable placeholder="请输入表描述" />
          </wd-form-item>
          <wd-form-item title="实体类名" title-width="200rpx" prop="className">
            <wd-input v-model="formData.className" clearable placeholder="请输入实体类名" />
          </wd-form-item>
          <wd-form-item title="类描述" title-width="200rpx" prop="classComment">
            <wd-input v-model="formData.classComment" clearable placeholder="请输入类描述" />
          </wd-form-item>
          <wd-form-item title="模块名" title-width="200rpx" prop="moduleName">
            <wd-input v-model="formData.moduleName" clearable placeholder="请输入模块名" />
          </wd-form-item>
          <wd-form-item title="业务名" title-width="200rpx" prop="businessName">
            <wd-input v-model="formData.businessName" clearable placeholder="请输入业务名" />
          </wd-form-item>
          <wd-form-item title="作者" title-width="200rpx" prop="author">
            <wd-input v-model="formData.author" clearable placeholder="请输入作者" />
          </wd-form-item>
          <!-- 模板类型 / 生成场景：依赖上级菜单、主子/树表关联等 PC 端配置，移动端仅展示 -->
          <wd-form-item title="模板类型" title-width="200rpx">
            <dict-tag :type="DICT_TYPE.INFRA_CODEGEN_TEMPLATE_TYPE" :value="formData.templateType" />
          </wd-form-item>
          <wd-form-item title="生成场景" title-width="200rpx">
            <dict-tag :type="DICT_TYPE.INFRA_CODEGEN_SCENE" :value="formData.scene" />
          </wd-form-item>
          <yd-form-picker
            v-model="formData.frontType"
            label="前端类型" prop="frontType"
            :dict-type="DICT_TYPE.INFRA_CODEGEN_FRONT_TYPE"
          />
          <wd-form-item title="备注" title-width="200rpx" prop="remark">
            <wd-textarea v-model="formData.remark" clearable placeholder="请输入备注" />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
      <view class="px-24rpx pt-16rpx text-24rpx text-[#999]">
        提示：上级菜单、主子表/树表关联等生成配置需在 PC 端设置。
      </view>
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
