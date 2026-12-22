<!-- 点检方案新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesDvCheckPlanSaveReqVO } from '@/api/mes/dv/check-plan'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createCheckPlan, getCheckPlan, updateCheckPlan } from '@/api/mes/dv/check-plan'
import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesAutoCodeRuleCode, MesDvCheckPlanStatusEnum } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

import MachineryList from '../components/machinery-list.vue'
import SubjectList from '../components/subject-list.vue'

const props = defineProps<{
  id?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}点检方案`)
const formLoading = ref(false)
const codeLoading = ref(false)
const formData = ref<Partial<MesDvCheckPlanSaveReqVO>>(getDefaultFormData())
const formSchema = createFormSchema({
  code: [{ required: true, message: '方案编码不能为空' }],
  name: [{ required: true, message: '方案名称不能为空' }],
  type: [{ required: true, message: '方案类型不能为空' }],
  cycleType: [{ required: true, message: '周期类型不能为空' }],
  cycleCount: [{ required: true, message: '周期数量不能为空' }],
})
const formRef = ref<FormInstance>()
const pickerVisible = ref<Record<string, boolean>>({})

/** 默认表单数据 */
function getDefaultFormData(): Partial<MesDvCheckPlanSaveReqVO> {
  return {
    code: '',
    name: '',
    type: undefined,
    startDate: undefined,
    endDate: undefined,
    cycleType: undefined,
    cycleCount: 1,
    status: MesDvCheckPlanStatusEnum.PREPARE,
    remark: '',
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/dv/checkplan/index')
}

/** 加载点检方案详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getCheckPlan(id)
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

/** 生成方案编码 */
async function handleGenerateCode() {
  if (codeLoading.value) {
    return
  }
  codeLoading.value = true
  try {
    formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.DV_CHECK_PLAN_CODE)
    toast.success('生成成功')
  } finally {
    codeLoading.value = false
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
      await updateCheckPlan(formData.value as MesDvCheckPlanSaveReqVO)
      toast.success('修改成功')
    } else {
      await createCheckPlan(formData.value as MesDvCheckPlanSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mes:dv:checkplan:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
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
          <wd-form-item title="方案编码" title-width="200rpx" prop="code">
            <wd-input
              v-model="formData.code"
              clearable
              placeholder="请输入或点击生成"
            >
              <template #suffix>
                <wd-button size="small" type="primary" variant="plain" :loading="codeLoading" @click="handleGenerateCode">
                  生成
                </wd-button>
              </template>
            </wd-input>
          </wd-form-item>
          <wd-form-item title="方案名称" title-width="200rpx" prop="name">
            <wd-input
              v-model="formData.name"
              clearable
              placeholder="请输入方案名称"
            />
          </wd-form-item>
          <yd-form-picker v-model="formData.type" label="方案类型" label-width="200rpx" prop="type" :dict-type="DICT_TYPE.MES_DV_SUBJECT_TYPE" placeholder="请选择方案类型" />
          <wd-form-item title="开始日期" title-width="200rpx" prop="startDate" is-link @click="pickerVisible.startDate = true">
            <view class="flex items-center justify-end gap-12rpx">
              <text class="text-28rpx" :class="formData.startDate == null ? 'text-[#999]' : 'text-[#333]'">
                {{ formData.startDate == null ? '请选择开始日期' : formatDate(formData.startDate) }}
              </text>
              <text v-if="formData.startDate != null" class="shrink-0 text-26rpx text-[#1677ff]" @click.stop="formData.startDate = undefined">
                清除
              </text>
            </view>
          </wd-form-item>
          <wd-datetime-picker
            v-model:visible="pickerVisible.startDate"
            :model-value="formData.startDate ?? ''"
            title="请选择开始日期"
            type="date"
            @update:model-value="formData.startDate = $event === '' ? undefined : $event"
          />
          <wd-form-item title="结束日期" title-width="200rpx" prop="endDate" is-link @click="pickerVisible.endDate = true">
            <view class="flex items-center justify-end gap-12rpx">
              <text class="text-28rpx" :class="formData.endDate == null ? 'text-[#999]' : 'text-[#333]'">
                {{ formData.endDate == null ? '请选择结束日期' : formatDate(formData.endDate) }}
              </text>
              <text v-if="formData.endDate != null" class="shrink-0 text-26rpx text-[#1677ff]" @click.stop="formData.endDate = undefined">
                清除
              </text>
            </view>
          </wd-form-item>
          <wd-datetime-picker
            v-model:visible="pickerVisible.endDate"
            :model-value="formData.endDate ?? ''"
            title="请选择结束日期"
            type="date"
            @update:model-value="formData.endDate = $event === '' ? undefined : $event"
          />
          <yd-form-picker v-model="formData.cycleType" label="周期类型" label-width="200rpx" prop="cycleType" :dict-type="DICT_TYPE.MES_DV_CYCLE_TYPE" placeholder="请选择周期类型" />
          <wd-form-item title="周期数量" title-width="200rpx" prop="cycleCount" center>
            <wd-input-number v-model="formData.cycleCount" :min="1" :precision="0" />
          </wd-form-item>
          <wd-form-item title="状态" title-width="200rpx" prop="status">
            <dict-tag :type="DICT_TYPE.MES_DV_CHECK_PLAN_STATUS" :value="formData.status" />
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
      <view v-if="props.id" class="mx-24rpx mt-24rpx rounded-12rpx bg-[#e6f4ff] px-24rpx py-18rpx text-26rpx text-[#0958d9]">
        草稿方案可维护关联设备和保养项目；保存关联会立即写入，请谨慎操作。
      </view>
      <MachineryList v-if="props.id" :plan-id="parseId(props.id) as number" />
      <SubjectList v-if="props.id" :plan-id="parseId(props.id) as number" :type="formData.type" />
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
