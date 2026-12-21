<!-- 生产退料新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesMdWorkstationRespVO } from '@/api/mes/md/workstation'
import type { MesProWorkOrderRespVO } from '@/api/mes/pro/work-order'
import type { MesWmReturnIssueRespVO, MesWmReturnIssueSaveReqVO } from '@/api/mes/wm/return-issue'

import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  createReturnIssue,
  finishReturnIssue,
  getReturnIssue,
  stockReturnIssue,
  submitReturnIssue,
  updateReturnIssue,
} from '@/api/mes/wm/return-issue'
import WorkstationFormPicker from '@/pages-mes/md/workstation/components/workstation-form-picker.vue'
import WorkOrderFormPicker from '@/pages-mes/pro/workorder/components/workorder-form-picker.vue'
import { delay, navigateBackPlus, showRecordNotFound } from '@/utils'
import { DICT_TYPE, MesAutoCodeRuleCode, MesWmReturnIssueStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

import ReturnIssueLineList from '../components/return-issue-line-list.vue'

/** 生产退料单（workstationCode 为前端展示字段，后端 VO 未返回） */
type ReturnIssue = MesWmReturnIssueSaveReqVO & Pick<MesWmReturnIssueRespVO, 'status' | 'workOrderCode' | 'workstationName'> & { workstationCode?: string }

const props = defineProps<{
  id?: number | string
  mode?: 'stock' | 'finish' | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const dialog = useDialog()
const toast = useToast()
const routeId = computed(() => props.id ? parseId(props.id) : undefined)
const routeMode = computed(() => String(props.mode || ''))
const currentMode = ref<string>()
const title = computed(() => {
  if (currentMode.value === 'stock') {
    return '执行入库上架'
  }
  if (currentMode.value === 'finish') {
    return '执行生产退料'
  }
  return `${formData.value.id ? '编辑' : '新增'}生产退料`
})
const formLoading = ref(false)
const submitLoading = ref(false)
const stockLoading = ref(false) // 上架状态
const finishLoading = ref(false)
const codeLoading = ref(false)
const formData = ref<Partial<ReturnIssue>>(getDefaultFormData())
const formSchema = createFormSchema({
  code: [{ required: true, message: '退料单编号不能为空' }],
  name: [{ required: true, message: '退料单名称不能为空' }],
  type: [{ required: true, message: '退料类型不能为空' }],
  workOrderId: [{ required: true, message: '生产工单不能为空' }],
})
const formRef = ref<FormInstance>()
const pickerVisible = ref<Record<string, boolean>>({})
const isEditable = computed(() => (
  ((!routeId.value && !formData.value.id) || formData.value.status === MesWmReturnIssueStatusEnum.PREPARE)
  && (!currentMode.value || currentMode.value === 'update')
))
const isStock = computed(() => currentMode.value === 'stock' && formData.value.status === MesWmReturnIssueStatusEnum.APPROVING)
const isFinish = computed(() => currentMode.value === 'finish' && formData.value.status === MesWmReturnIssueStatusEnum.APPROVED)
const isHeaderReadonly = computed(() => Boolean(formData.value.id) && !isEditable.value)
const canSubmit = computed(() => (
  isEditable.value
  && formData.value.id
  && formData.value.status === MesWmReturnIssueStatusEnum.PREPARE
))

/** 默认表单数据 */
function getDefaultFormData(): Partial<ReturnIssue> {
  return {}
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/returnissue/index')
}

/** 加载生产退料详情 */
async function getDetail() {
  if (!formData.value.id) {
    return
  }
  const data = await getReturnIssue(formData.value.id)
  if (!data) {
    showRecordNotFound()
    return handleBack()
  }
  formData.value = data
}

/** 打开退料日期选择 */
function openReturnDatePicker() {
  if (isHeaderReadonly.value) {
    return
  }
  pickerVisible.value.returnDate = true
}

/** 工单变更 */
function handleWorkOrderChange(workOrder?: MesProWorkOrderRespVO) {
  formData.value.workOrderId = workOrder?.id
  formData.value.workOrderCode = workOrder?.code
}

/** 工作站变更 */
function handleWorkstationChange(workstation?: MesMdWorkstationRespVO) {
  formData.value.workstationId = workstation?.id
  formData.value.workstationCode = workstation?.code
  formData.value.workstationName = workstation?.name
}

/** 生成退料单编号 */
async function handleGenerateCode() {
  if (codeLoading.value || isHeaderReadonly.value) {
    return
  }
  codeLoading.value = true
  try {
    formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_RETURN_ISSUE_CODE)
  } finally {
    codeLoading.value = false
  }
}

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }

  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateReturnIssue(formData.value as MesWmReturnIssueSaveReqVO)
      toast.success('修改成功')
    } else {
      const id = await createReturnIssue(formData.value as MesWmReturnIssueSaveReqVO)
      toast.success('新增成功')
      formData.value.id = id
      formData.value.status = MesWmReturnIssueStatusEnum.PREPARE
    }
    // 通知列表刷新
    uni.$emit('mes:wm:returnissue:reload')
  } finally {
    formLoading.value = false
  }
}

/** 提交生产退料单 */
async function handleSubmitIssue() {
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  if (!formData.value.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认提交该退料单？提交后将不能修改。',
    })
  } catch {
    return
  }
  submitLoading.value = true
  try {
    await updateReturnIssue(formData.value as MesWmReturnIssueSaveReqVO)
    await submitReturnIssue(formData.value.id)
    toast.success('提交成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:returnissue:reload')
    delay(handleBack)
  } finally {
    submitLoading.value = false
  }
}

/** 执行入库上架 */
async function handleStockIssue() {
  if (!formData.value.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认执行入库上架？',
    })
  } catch {
    return
  }
  stockLoading.value = true
  try {
    await stockReturnIssue(formData.value.id)
    toast.success('上架成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:returnissue:reload')
    delay(handleBack)
  } finally {
    stockLoading.value = false
  }
}

/** 执行生产退料 */
async function handleFinishIssue() {
  if (!formData.value.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认完成该退料单并执行退料吗？',
    })
  } catch {
    return
  }
  finishLoading.value = true
  try {
    await finishReturnIssue(formData.value.id)
    toast.success('执行成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:returnissue:reload')
    delay(handleBack)
  } finally {
    finishLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  if (props.id != null && !routeId.value) {
    return handleBack()
  }
  formData.value.id = routeId.value
  currentMode.value = routeMode.value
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
          <wd-form-item title="退料单编号" title-width="200rpx" prop="code">
            <view class="flex items-center gap-16rpx">
              <wd-input
                v-model="formData.code"
                class="min-w-0 flex-1"
                clearable
                :disabled="isHeaderReadonly"
                placeholder="请输入退料单编号"
              />
              <wd-button v-if="!isHeaderReadonly" size="small" type="primary" :loading="codeLoading" @click="handleGenerateCode">
                生成
              </wd-button>
            </view>
          </wd-form-item>
          <wd-form-item title="退料单名称" title-width="200rpx" prop="name">
            <wd-input v-model="formData.name" clearable :disabled="isHeaderReadonly" placeholder="请输入退料单名称" />
          </wd-form-item>
          <yd-form-picker
            v-model="formData.type"
            label="退料类型"
            label-width="200rpx"
            prop="type"
            :dict-type="DICT_TYPE.MES_WM_RETURN_ISSUE_TYPE"
            placeholder="请选择退料类型"
            :disabled="isHeaderReadonly"
          />
          <WorkOrderFormPicker
            v-model="formData.workOrderId"
            label="生产工单"
            label-width="200rpx"
            prop="workOrderId"
            placeholder="请选择生产工单"
            :disabled="isHeaderReadonly"
            @change="handleWorkOrderChange"
          />
          <WorkstationFormPicker
            v-model="formData.workstationId"
            label="工作站"
            label-width="200rpx"
            prop="workstationId"
            placeholder="请选择工作站"
            :disabled="isHeaderReadonly"
            @change="handleWorkstationChange"
          />
          <wd-form-item
            title="退料日期"
            title-width="200rpx"
            prop="returnDate"
            :is-link="!isHeaderReadonly"
            placeholder="请选择退料日期"
            :value="formatDateTime(formData.returnDate)"
            @click="openReturnDatePicker"
          />
          <wd-datetime-picker
            v-model:visible="pickerVisible.returnDate"
            :model-value="formData.returnDate ?? ''"
            title="请选择退料日期"
            type="datetime"
            @update:model-value="formData.returnDate = $event === '' ? undefined : $event"
          />
          <wd-form-item v-if="formData.id" title="单据状态" title-width="200rpx" prop="status">
            <dict-tag :type="DICT_TYPE.MES_WM_RETURN_ISSUE_STATUS" :value="formData.status" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="200rpx" prop="remark">
            <wd-textarea
              v-model="formData.remark"
              placeholder="请输入备注"
              :disabled="isHeaderReadonly"
              :maxlength="200"
              show-word-limit
              clearable
            />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>

      <ReturnIssueLineList
        v-if="formData.id"
        :issue-id="formData.id"
        :readonly="!isEditable"
        :stock-mode="isStock"
      />

      <view v-if="isStock" class="mx-24rpx mt-24rpx rounded-12rpx bg-[#f6ffed] p-24rpx text-26rpx text-[#389e0d] leading-42rpx">
        请核对退料物料和入库明细数量后再执行上架；当前只验证确认框，不确认真实上架。
      </view>
      <view v-if="isFinish" class="mx-24rpx mt-24rpx rounded-12rpx bg-[#f6ffed] p-24rpx text-26rpx text-[#389e0d] leading-42rpx">
        执行退料将完成退料业务流转，H5 验证时只打开确认框并取消。
      </view>
      <view class="h-180rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="isEditable"
          class="flex-1"
          type="primary"
          :loading="formLoading" @click="handleSubmit"
        >
          保存
        </wd-button>
        <wd-button
          v-if="canSubmit"
          class="flex-1"
          type="warning"
          :loading="submitLoading" @click="handleSubmitIssue"
        >
          提交
        </wd-button>
        <wd-button
          v-if="isStock"
          class="flex-1"
          type="success"
          :loading="stockLoading" @click="handleStockIssue"
        >
          执行上架
        </wd-button>
        <wd-button
          v-if="isFinish"
          class="flex-1"
          type="success"
          :loading="finishLoading" @click="handleFinishIssue"
        >
          执行退料
        </wd-button>
      </view>
    </view>
  </view>
</template>
