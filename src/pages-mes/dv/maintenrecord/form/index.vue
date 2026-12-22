<!-- 保养记录新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesDvCheckPlanRespVO } from '@/api/mes/dv/check-plan'
import type { MesDvMachineryRespVO } from '@/api/mes/dv/machinery'
import type { MesDvMaintenRecordRespVO, MesDvMaintenRecordSaveReqVO } from '@/api/mes/dv/mainten-record'

import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createMaintenRecord, getMaintenRecord, submitMaintenRecord, updateMaintenRecord } from '@/api/mes/dv/mainten-record'
import UserFormPicker from '@/components/system-select/user-form-picker.vue'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesDvMaintenRecordStatusEnum, MesDvSubjectTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

import CheckPlanPicker from '../../checkplan/components/check-plan-picker.vue'
import MachineryPicker from '../../machinery/components/machinery-picker.vue'
import MaintenRecordLineList from '../components/mainten-record-line-list.vue'

const props = defineProps<{
  id?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const dialog = useDialog()
const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}保养记录`)
const formLoading = ref(false)
const submitLoading = ref(false)
type MesDvMaintenRecordFormData = Partial<MesDvMaintenRecordSaveReqVO & Pick<MesDvMaintenRecordRespVO, 'status' | 'machineryCode' | 'machineryName' | 'planCode' | 'planName' | 'machineryBrand' | 'machinerySpecification' | 'planCycleCount' | 'planCycleType'>>
const formData = ref<MesDvMaintenRecordFormData>(getDefaultFormData())
const formSchema = createFormSchema({
  machineryId: [{ required: true, message: '设备不能为空' }],
  maintenTime: [{ required: true, message: '保养时间不能为空' }],
})
const formRef = ref<FormInstance>()
const machineryPickerRef = ref<InstanceType<typeof MachineryPicker>>()
const planPickerRef = ref<InstanceType<typeof CheckPlanPicker>>()
const pickerVisible = ref<Record<string, boolean>>({})
const canSubmit = computed(() => (
  formData.value.id
  && formData.value.status === MesDvMaintenRecordStatusEnum.PREPARE
))
const selectedMachineryText = computed(() => formData.value.machineryId
  ? `${formData.value.machineryCode || ''} ${formData.value.machineryName || ''}`.trim()
  : '')
const selectedPlanText = computed(() => formData.value.planId
  ? `${formData.value.planCode || ''} ${formData.value.planName || ''}`.trim()
  : '')

/** 默认表单数据 */
function getDefaultFormData(): MesDvMaintenRecordFormData {
  return {
    planId: undefined,
    machineryId: undefined,
    maintenTime: undefined,
    userId: undefined,
    status: undefined,
    remark: '',
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/dv/maintenrecord/index')
}

/** 加载保养记录详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getMaintenRecord(id)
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

/** 初始化页面数据 */
async function initPage() {
  if (props.id == null) {
    formData.value = getDefaultFormData()
    return
  }
  if (!formData.value.id || formData.value.id !== parseId(props.id)) {
    formData.value = getDefaultFormData()
    await getDetail()
  }
}

/** 打开设备选择器 */
function openMachineryPicker() {
  machineryPickerRef.value?.open()
}

/** 打开计划选择器 */
function openPlanPicker() {
  planPickerRef.value?.open()
}

/** 确认选择设备 */
function handleMachineryConfirm(item: MesDvMachineryRespVO) {
  formData.value = {
    ...formData.value,
    machineryId: item.id,
    machineryCode: item.code,
    machineryName: item.name,
    machineryBrand: item.brand,
    machinerySpecification: item.specification,
  }
}

/** 确认选择计划 */
function handlePlanConfirm(item: MesDvCheckPlanRespVO) {
  formData.value = {
    ...formData.value,
    planId: item.id,
    planCode: item.code,
    planName: item.name,
    planCycleCount: item.cycleCount,
    planCycleType: item.cycleType,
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
    const data = {
      ...formData.value,
      status: undefined,
    }
    // 提交请求
    if (formData.value.id) {
      await updateMaintenRecord(data as MesDvMaintenRecordSaveReqVO)
      toast.success('修改成功')
    } else {
      await createMaintenRecord(data as MesDvMaintenRecordSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mes:dv:maintenrecord:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 提交保养记录 */
async function handleSubmitRecord() {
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
      msg: '确认提交该保养记录？提交后将不能修改。',
    })
  } catch {
    return
  }

  submitLoading.value = true
  try {
    const data = {
      ...formData.value,
      status: undefined,
    }
    await updateMaintenRecord(data as MesDvMaintenRecordSaveReqVO)
    await submitMaintenRecord(formData.value.id)
    toast.success('提交成功')
    uni.$emit('mes:dv:maintenrecord:reload')
    delay(handleBack)
  } finally {
    submitLoading.value = false
  }
}

/** 初始化 */
onMounted(initPage)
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
          <wd-form-item
            title="设备"
            title-width="200rpx"
            prop="machineryId"
            is-link
            :value="selectedMachineryText"
            placeholder="请选择设备"
            @click="openMachineryPicker"
          />
          <wd-form-item
            title="保养计划"
            title-width="200rpx"
            prop="planId"
            is-link
            :value="selectedPlanText"
            placeholder="请选择保养计划"
            @click="openPlanPicker"
          />
          <UserFormPicker
            v-model="formData.userId"
            label="保养人"
            label-width="200rpx"
            prop="userId"
            placeholder="请选择保养人"
          />
          <wd-form-item
            title="保养时间"
            title-width="200rpx"
            prop="maintenTime"
            is-link
            placeholder="请选择保养时间"
            :value="formatDateTime(formData.maintenTime)"
            @click="pickerVisible.maintenTime = true"
          />
          <wd-datetime-picker
            v-model:visible="pickerVisible.maintenTime"
            :model-value="formData.maintenTime ?? ''"
            title="请选择保养时间"
            type="datetime"
            @update:model-value="formData.maintenTime = $event === '' ? undefined : $event"
          />
          <wd-form-item v-if="props.id" title="状态" title-width="200rpx" prop="status">
            <dict-tag :type="DICT_TYPE.MES_MAINTEN_RECORD_STATUS" :value="formData.status" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="200rpx" prop="remark">
            <wd-textarea
              v-model="formData.remark"
              placeholder="请输入备注"
              :maxlength="200"
              show-word-limit
              clearable
            />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
      <MaintenRecordLineList v-if="props.id" :record-id="parseId(props.id) as number" />
      <view class="h-180rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="primary" :loading="formLoading" @click="handleSubmit">
          保存
        </wd-button>
        <wd-button
          v-if="canSubmit"
          class="flex-1"
          type="success"
          :loading="submitLoading"
          @click="handleSubmitRecord"
        >
          提交
        </wd-button>
      </view>
    </view>
    <MachineryPicker ref="machineryPickerRef" @confirm="handleMachineryConfirm" />
    <CheckPlanPicker
      ref="planPickerRef"
      title="选择保养计划"
      :type="MesDvSubjectTypeEnum.MAINTENANCE"
      @confirm="handlePlanConfirm"
    />
  </view>
</template>
