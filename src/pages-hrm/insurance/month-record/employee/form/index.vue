<!-- 员工月度社保的参保方案调整表单 -->
<script lang="ts" setup>
import type { InsuranceMonthEmployeeProject } from '@/api/hrm/insurance/month-record/employee'
import type { HrmInsuranceSchemeRespVO } from '@/api/hrm/insurance/scheme'
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'

import { onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  getInsuranceMonthEmployeeRecord,
  updateInsuranceMonthEmployeeRecord,
} from '@/api/hrm/insurance/month-record/employee'
import { getInsuranceScheme } from '@/api/hrm/insurance/scheme'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, HrmInsuranceSchemeType } from '@/utils/constants'
import { formatDisplayPercent } from '@/utils/number'

import InsuranceSchemeFormPicker from '@/pages-hrm/insurance/scheme/components/insurance-scheme-form-picker.vue'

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
const formLoading = ref(false) // 表单提交状态
const formRef = ref<FormInstance>() // 表单引用
const projectList = ref<InsuranceMonthEmployeeProject[]>([]) // 参保项目列表
const formData = ref({
  id: undefined as number | undefined,
  employeeName: undefined as string | undefined,
  jobNumber: undefined as string | undefined,
  schemeId: undefined as number | undefined,
  schemeType: undefined as number | undefined,
  status: undefined as number | undefined,
}) // 表单数据

const formSchema = createFormSchema({
  schemeId: [{ required: true, message: '请选择社保方案' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const detail = await getInsuranceMonthEmployeeRecord(id)
    if (!detail) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    formData.value = {
      id: detail.id,
      employeeName: detail.employeeName,
      jobNumber: detail.jobNumber,
      schemeId: detail.schemeId,
      schemeType: detail.schemeType,
      status: detail.status,
    }
    projectList.value = [
      ...(detail.socialSecurityProjectList || []),
      ...(detail.providentFundProjectList || []),
    ].map(project => ({ ...project }))
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 切换参保方案 */
async function handleSchemeChange(scheme?: HrmInsuranceSchemeRespVO) {
  if (!scheme?.id) {
    projectList.value = []
    return
  }
  const detail = await getInsuranceScheme(scheme.id)
  formData.value.schemeType = detail.type
  projectList.value = (detail.projectList || []).map(project => ({
    ...project,
    schemeProjectId: project.id,
  }))
}

/** 构建参保项目修改参数 */
function buildProjectUpdateList() {
  return projectList.value.map(project => ({
    schemeProjectId: project.schemeProjectId!,
    ...(formData.value.schemeType === HrmInsuranceSchemeType.PROPORTION
      ? { baseAmount: project.baseAmount }
      : {
          corporateAmount: project.corporateAmount,
          personalAmount: project.personalAmount,
        }),
  }))
}

/** 提交表单 */
async function handleSubmit() {
  if (!formRef.value) {
    return
  }
  const { valid } = await formRef.value.validate()
  if (!valid || !formData.value.id || !formData.value.schemeId) {
    return
  }
  formLoading.value = true
  try {
    await updateInsuranceMonthEmployeeRecord({
      id: formData.value.id,
      schemeId: formData.value.schemeId,
      projects: buildProjectUpdateList(),
    })
    toast.success('更新成功')
    uni.$emit('hrm:insurance:month-employee:reload')
    navigateBackPlus()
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
      title="调整参保方案"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单区域 -->
    <view class="pb-160rpx">
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-cell
            title="员工"
            :value="`${formData.employeeName || ''}${formData.jobNumber ? ` / ${formData.jobNumber}` : ''}`"
          />
          <InsuranceSchemeFormPicker
            v-model="formData.schemeId"
            label="参保方案"
            prop="schemeId"
            placeholder="请选择参保方案"
            @change="handleSchemeChange"
          />
          <wd-cell title="状态">
            <dict-tag
              :type="DICT_TYPE.HRM_INSURANCE_EMP_STATUS"
              :value="formData.status"
            />
          </wd-cell>
        </wd-cell-group>
      </wd-form>

      <view class="mx-24rpx mt-24rpx">
        <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
          缴费项目
        </view>
        <view v-if="!projectList.length" class="rounded-12rpx bg-white p-48rpx text-center text-28rpx text-[#999]">
          请先选择参保方案
        </view>
        <view
          v-for="(item, index) in projectList"
          :key="item.schemeProjectId || index"
          class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="mb-16rpx flex items-center justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-30rpx text-[#333] font-semibold">
              {{ item.name }}
            </view>
            <dict-tag
              v-if="item.type != null"
              :type="DICT_TYPE.HRM_INSURANCE_PROJECT_TYPE"
              :value="item.type"
            />
          </view>
          <view v-if="formData.schemeType === HrmInsuranceSchemeType.PROPORTION" class="flex flex-col gap-12rpx">
            <wd-cell title="缴纳基数" title-width="180rpx">
              <wd-input-number
                v-model="item.baseAmount"
                allow-null
                :precision="2"
                :min="0"
                :step="1"
              />
            </wd-cell>
            <view class="text-26rpx text-[#666]">
              公司比例：{{ formatDisplayPercent(item.corporateRate) }}
              <text class="mx-8rpx text-[#ddd]">|</text>
              个人比例：{{ formatDisplayPercent(item.personalRate) }}
            </view>
          </view>
          <view v-else class="flex flex-col gap-12rpx">
            <wd-cell title="公司金额" title-width="180rpx">
              <wd-input-number
                v-model="item.corporateAmount"
                allow-null
                :precision="2"
                :min="0"
                :step="1"
              />
            </wd-cell>
            <wd-cell title="个人金额" title-width="180rpx">
              <wd-input-number
                v-model="item.personalAmount"
                allow-null
                :precision="2"
                :min="0"
                :step="1"
              />
            </wd-cell>
          </view>
        </view>
      </view>
    </view>

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
