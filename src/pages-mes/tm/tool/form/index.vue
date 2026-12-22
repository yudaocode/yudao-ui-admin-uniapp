<!-- 工具新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesTmToolSaveReqVO } from '@/api/mes/tm/tool'
import type { MesTmToolTypeRespVO } from '@/api/mes/tm/tool/type'

import { computed, onMounted, reactive, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createTool, getTool, updateTool } from '@/api/mes/tm/tool'
import { getToolType } from '@/api/mes/tm/tool/type'
import ToolTypeFormPicker from '@/pages-mes/tm/tool/type/components/tool-type-form-picker.vue'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesAutoCodeRuleCode, MesMaintenTypeEnum, MesToolStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}工具`)
const formLoading = ref(false)
const codeLoading = ref(false)
const formData = ref<Partial<MesTmToolSaveReqVO>>({
  id: undefined,
  code: '',
  name: '',
  brand: '',
  specification: '',
  toolTypeId: undefined,
  quantity: 1,
  availableQuantity: 1,
  status: MesToolStatusEnum.STORE,
  maintenType: undefined,
  nextMaintenPeriod: undefined,
  nextMaintenDate: undefined,
  remark: '',
})
const formSchema = createFormSchema({
  code: [{ required: true, message: '工具编码不能为空' }, { max: 64, message: '工具编码长度不能超过 64 个字符' }],
  name: [{ required: true, message: '工具名称不能为空' }, { max: 255, message: '工具名称长度不能超过 255 个字符' }],
  toolTypeId: [{ required: true, message: '工具类型不能为空' }],
  quantity: [{ required: true, message: '数量不能为空' }],
  status: [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()
const selectedToolType = ref<MesTmToolTypeRespVO>()
const dateVisible = reactive({
  nextMaintenDate: false,
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/tm/tool/index')
}

/** 加载工具详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getTool(id)
    if (!data) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    formData.value = data
  } catch (error) {
    handleBack()
    throw error
  }
  if (formData.value.toolTypeId) {
    selectedToolType.value = await getToolType(formData.value.toolTypeId)
  }
}

/** 生成工具编码 */
async function handleGenerateCode() {
  if (codeLoading.value) {
    return
  }
  codeLoading.value = true
  try {
    formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.TM_TOOL_CODE)
    toast.success('生成成功')
  } finally {
    codeLoading.value = false
  }
}

/** 工具类型变更 */
function handleToolTypeChange(toolType?: MesTmToolTypeRespVO) {
  selectedToolType.value = toolType
  if (selectedToolType.value?.codeFlag === true) {
    formData.value.quantity = 1
    formData.value.availableQuantity = 1
  }
}

/** 库存数量变更 */
function handleQuantityChange(value: number) {
  if (!props.id) {
    formData.value.availableQuantity = value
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
    if (formData.value.maintenType !== MesMaintenTypeEnum.REGULAR) {
      formData.value.nextMaintenDate = undefined
    }
    if (formData.value.maintenType !== MesMaintenTypeEnum.USAGE) {
      formData.value.nextMaintenPeriod = undefined
    }
    // 提交请求
    if (formData.value.id) {
      await updateTool(formData.value as MesTmToolSaveReqVO)
      toast.success('修改成功')
    } else {
      await createTool(formData.value as MesTmToolSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mes:tm:tool:reload')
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
    <wd-navbar :title="title" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 表单 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="工具编码" title-width="220rpx" prop="code">
            <wd-input v-model="formData.code" placeholder="请输入或点击生成" :disabled="!!props.id" clearable>
              <template v-if="!props.id" #suffix>
                <wd-button size="small" type="primary" variant="plain" :loading="codeLoading" @click="handleGenerateCode">
                  生成
                </wd-button>
              </template>
            </wd-input>
          </wd-form-item>
          <wd-form-item title="工具名称" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入工具名称" clearable />
          </wd-form-item>
          <wd-form-item title="品牌" title-width="220rpx" prop="brand">
            <wd-input v-model="formData.brand" placeholder="请输入品牌" clearable />
          </wd-form-item>
          <wd-form-item title="型号规格" title-width="220rpx" prop="specification">
            <wd-input v-model="formData.specification" placeholder="请输入型号规格" clearable />
          </wd-form-item>
          <ToolTypeFormPicker v-model="formData.toolTypeId" label="工具类型" label-width="220rpx" prop="toolTypeId" placeholder="请选择工具类型" @change="handleToolTypeChange" />
          <wd-form-item title="库存数量" title-width="220rpx" prop="quantity" center>
            <wd-input-number v-model="formData.quantity" :min="1" :precision="0" :disabled="selectedToolType?.codeFlag === true" @change="handleQuantityChange" />
          </wd-form-item>
          <wd-form-item title="可用数量" title-width="220rpx" prop="availableQuantity" center>
            <wd-input-number v-model="formData.availableQuantity" :min="0" :precision="0" disabled />
          </wd-form-item>
          <yd-form-picker v-model="formData.status" label="状态" label-width="220rpx" prop="status" :dict-type="DICT_TYPE.MES_TM_TOOL_STATUS" placeholder="请选择状态" disabled />
          <yd-form-picker v-model="formData.maintenType" label="保养维护类型" label-width="220rpx" prop="maintenType" :dict-type="DICT_TYPE.MES_TM_MAINTEN_TYPE" placeholder="请选择保养维护类型" />
          <wd-form-item v-if="formData.maintenType === MesMaintenTypeEnum.REGULAR" title="下次保养日期" title-width="220rpx" prop="nextMaintenDate" is-link :value="formatDateTime(formData.nextMaintenDate)" placeholder="请选择下次保养日期" @click="dateVisible.nextMaintenDate = true" />
          <wd-datetime-picker v-model:visible="dateVisible.nextMaintenDate" :model-value="formData.nextMaintenDate ?? ''" title="请选择下次保养日期" type="datetime" @update:model-value="formData.nextMaintenDate = $event === '' ? undefined : $event" />
          <wd-form-item v-if="formData.maintenType === MesMaintenTypeEnum.USAGE" title="下次保养周期" title-width="220rpx" prop="nextMaintenPeriod" center>
            <wd-input-number v-model="formData.nextMaintenPeriod" allow-null :min="1" :precision="0" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="200" show-word-limit clearable />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
          保存
        </wd-button>
      </view>
    </view>
  </view>
</template>
