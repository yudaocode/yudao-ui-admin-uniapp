<!-- 排班计划新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesCalPlanSaveReqVO } from '@/api/mes/cal/plan'

import { computed, onMounted, reactive, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { confirmPlan, createPlan, getPlan, updatePlan } from '@/api/mes/cal/plan'
import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesAutoCodeRuleCode, MesCalPlanStatusEnum, MesCalShiftMethodEnum, MesCalShiftTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

import PlanShiftList from '../components/plan-shift-list.vue'
import PlanTeamList from '../components/plan-team-list.vue'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const dialog = useDialog()
const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}排班计划`)
const formLoading = ref(false)
const codeLoading = ref(false)
const confirmLoading = ref(false)
const formRef = ref<FormInstance>()
const formData = ref<Partial<MesCalPlanSaveReqVO>>(getDefaultFormData())
const dateVisible = reactive({
  startDate: false,
  endDate: false,
})
const formSchema = createFormSchema({
  code: [{ required: true, message: '计划编码不能为空' }],
  name: [{ required: true, message: '计划名称不能为空' }],
  calendarType: [{ required: true, message: '班组类型不能为空' }],
  startDate: [{ required: true, message: '开始日期不能为空' }],
  endDate: [{ required: true, message: '结束日期不能为空' }],
  shiftType: [{ required: true, message: '轮班方式不能为空' }],
})
const isPrepare = computed(() => formData.value.status === MesCalPlanStatusEnum.PREPARE)
const showShiftMethod = computed(() => !!formData.value.shiftType && formData.value.shiftType !== MesCalShiftTypeEnum.SINGLE)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/cal/plan/index')
}

/** 默认表单数据 */
function getDefaultFormData(): Partial<MesCalPlanSaveReqVO> {
  return {
    code: '',
    name: '',
    calendarType: undefined,
    startDate: undefined,
    endDate: undefined,
    shiftType: undefined,
    shiftMethod: undefined,
    shiftCount: undefined,
    status: MesCalPlanStatusEnum.PREPARE,
    remark: '',
  }
}

/** 加载排班计划详情 */
async function getDetail() {
  if (props.id == null) {
    formData.value = getDefaultFormData()
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getPlan(id)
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

/** 生成排班计划编码 */
async function handleGenerateCode() {
  if (codeLoading.value) {
    return
  }
  codeLoading.value = true
  try {
    formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.CAL_PLAN_CODE)
    toast.success('生成成功')
  } finally {
    codeLoading.value = false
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
    const shiftMethod = showShiftMethod.value ? formData.value.shiftMethod : undefined
    const data: Partial<MesCalPlanSaveReqVO> = {
      ...formData.value,
      shiftMethod,
      shiftCount: shiftMethod === MesCalShiftMethodEnum.DAY ? formData.value.shiftCount : undefined,
    }
    // 提交请求
    if (formData.value.id) {
      await updatePlan(data as MesCalPlanSaveReqVO)
      toast.success('修改成功')
    } else {
      await createPlan(data as MesCalPlanSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mes:cal:plan:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 确认计划 */
async function handleConfirm() {
  if (!formData.value.id) {
    return
  }
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  try {
    await dialog.confirm({
      title: '确认计划',
      msg: '确认前会先保存当前计划，确认后将生成班组排班记录且不可再修改。确定继续吗？',
    })
  } catch {
    return
  }
  confirmLoading.value = true
  try {
    const shiftMethod = showShiftMethod.value ? formData.value.shiftMethod : undefined
    await updatePlan({
      ...formData.value,
      shiftMethod,
      shiftCount: shiftMethod === MesCalShiftMethodEnum.DAY ? formData.value.shiftCount : undefined,
    } as MesCalPlanSaveReqVO)
    await confirmPlan(formData.value.id)
    toast.success('确认成功')
    uni.$emit('mes:cal:plan:reload')
    delay(handleBack)
  } finally {
    confirmLoading.value = false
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
          <wd-form-item title="计划编码" title-width="220rpx" prop="code">
            <wd-input v-model="formData.code" placeholder="请输入或点击生成" clearable>
              <template #suffix>
                <wd-button size="small" type="primary" variant="plain" :loading="codeLoading" @click="handleGenerateCode">
                  生成
                </wd-button>
              </template>
            </wd-input>
          </wd-form-item>
          <wd-form-item title="计划名称" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入计划名称" clearable />
          </wd-form-item>
          <yd-form-picker v-model="formData.calendarType" label="班组类型" label-width="220rpx" prop="calendarType" :dict-type="DICT_TYPE.MES_CAL_CALENDAR_TYPE" placeholder="请选择班组类型" />
          <wd-form-item title="开始日期" title-width="220rpx" prop="startDate" is-link :value="formatDateTime(formData.startDate)" placeholder="请选择开始日期" @click="dateVisible.startDate = true" />
          <wd-datetime-picker v-model:visible="dateVisible.startDate" :model-value="formData.startDate ?? ''" title="请选择开始日期" type="date" @update:model-value="formData.startDate = $event === '' ? undefined : $event" />
          <wd-form-item title="结束日期" title-width="220rpx" prop="endDate" is-link :value="formatDateTime(formData.endDate)" placeholder="请选择结束日期" @click="dateVisible.endDate = true" />
          <wd-datetime-picker v-model:visible="dateVisible.endDate" :model-value="formData.endDate ?? ''" title="请选择结束日期" type="date" @update:model-value="formData.endDate = $event === '' ? undefined : $event" />
          <yd-form-picker v-model="formData.shiftType" label="轮班方式" label-width="220rpx" prop="shiftType" :dict-type="DICT_TYPE.MES_CAL_SHIFT_TYPE" placeholder="请选择轮班方式" />
          <yd-form-picker v-if="showShiftMethod" v-model="formData.shiftMethod" label="倒班方式" label-width="220rpx" prop="shiftMethod" :dict-type="DICT_TYPE.MES_CAL_SHIFT_METHOD" placeholder="请选择倒班方式" />
          <wd-form-item v-if="formData.shiftMethod === MesCalShiftMethodEnum.DAY" title="倒班天数" title-width="220rpx" prop="shiftCount" center>
            <wd-input-number v-model="formData.shiftCount" allow-null :min="1" :precision="0" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="200" show-word-limit clearable />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>

      <view v-if="props.id" class="mx-24rpx mt-24rpx rounded-12rpx bg-[#fff7e6] p-20rpx text-26rpx text-[#8a5a00]">
        新增排班计划会自动生成默认班次。确认计划前，请检查班次和班组数量；确认后不可再编辑。
      </view>
      <PlanShiftList v-if="props.id" :plan-id="parseId(props.id) as number" :editable="isPrepare" />
      <PlanTeamList v-if="props.id" :plan-id="parseId(props.id) as number" :editable="isPrepare" />
      <view v-else class="mx-24rpx mt-24rpx rounded-12rpx bg-[#fff7e6] p-20rpx text-26rpx text-[#8a5a00]">
        保存排班计划后，可继续维护班次和班组。
      </view>
      <view class="h-180rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="formData.id && isPrepare" class="flex-1" type="warning" :loading="confirmLoading" @click="handleConfirm">
          确认计划
        </wd-button>
        <wd-button class="flex-1" type="primary" :loading="formLoading" @click="handleSubmit">
          保存
        </wd-button>
      </view>
    </view>
  </view>
</template>
