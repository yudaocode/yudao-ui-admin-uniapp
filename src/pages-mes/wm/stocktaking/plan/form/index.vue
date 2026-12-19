<!-- 盘点方案新增和编辑表单 -->
<script lang="ts" setup>
import type { MesWmStockTakingPlanRespVO, MesWmStockTakingPlanSaveReqVO } from '@/api/mes/wm/stocktaking/plan'
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { parseId } from '@/utils/id'
import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createStockTakingPlan, getStockTakingPlan, updateStockTakingPlan } from '@/api/mes/wm/stocktaking/plan'
import { navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE, MesAutoCodeRuleCode, MesWmStockTakingTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { createFormSchema } from '@/utils/wot'

import PlanParamList from '../components/plan-param-list.vue'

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
const routeId = computed(() => props.id ? parseId(props.id) : undefined)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}盘点方案`)
const formLoading = ref(false)
const codeLoading = ref(false)
type MesWmStockTakingPlanFormData = Partial<MesWmStockTakingPlanSaveReqVO & Pick<MesWmStockTakingPlanRespVO, 'status'>>
const formData = ref<MesWmStockTakingPlanFormData>(getDefaultFormData())
const formRef = ref<FormInstance>()
const pickerVisible = ref<Record<string, boolean>>({})
const isDynamicType = computed(() => formData.value.type === MesWmStockTakingTypeEnum.DYNAMIC)
const canMaintainParams = computed(() => formData.value.id !== undefined && formData.value.status === CommonStatusEnum.DISABLE)
const formSchema = createFormSchema({
  code: [{ required: true, message: '方案编码不能为空' }],
  name: [{ required: true, message: '方案名称不能为空' }],
  type: [{ required: true, message: '盘点类型不能为空' }],
  startTime: [{ required: () => isDynamicType.value, message: '开始时间不能为空' }],
  endTime: [
    { required: () => isDynamicType.value, message: '结束时间不能为空' },
    {
      validator: () => {
        if (!isDynamicType.value || !formData.value.startTime || !formData.value.endTime) {
          return true
        }
        return formData.value.endTime > formData.value.startTime
          || '结束时间必须晚于开始时间'
      },
    },
  ],
})

/** 默认表单数据 */
function getDefaultFormData(): MesWmStockTakingPlanFormData {
  return {
    blindFlag: false,
    frozen: false,
    status: CommonStatusEnum.DISABLE,
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/stocktaking/plan/index')
}

/** 加载盘点方案详情 */
async function getDetail() {
  if (!formData.value.id) {
    return
  }
  formData.value = await getStockTakingPlan(formData.value.id)
}

/** 生成方案编码 */
async function handleGenerateCode() {
  if (codeLoading.value) {
    return
  }
  codeLoading.value = true
  try {
    formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_STOCK_TAKING_PLAN_CODE)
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
    if (!isDynamicType.value) {
      formData.value.startTime = undefined
      formData.value.endTime = undefined
    }
    // 提交请求
    if (formData.value.id) {
      await updateStockTakingPlan(formData.value as MesWmStockTakingPlanSaveReqVO)
      toast.success('修改成功')
    } else {
      const id = await createStockTakingPlan(formData.value as MesWmStockTakingPlanSaveReqVO)
      formData.value.id = id
      formData.value.status = CommonStatusEnum.DISABLE
      toast.success('新增成功')
    }
    // 通知列表刷新
    uni.$emit('mes:wm:stocktaking:plan:reload')
    await getDetail()
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  if (props.id != null && !routeId.value) {
    return handleBack()
  }
  formData.value.id = routeId.value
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
          <wd-form-item title="方案编码" title-width="220rpx" prop="code">
            <view class="flex items-center gap-16rpx">
              <wd-input
                v-model="formData.code"
                class="min-w-0 flex-1"
                clearable
                placeholder="请输入方案编码"
              />
              <wd-button size="small" type="primary" :loading="codeLoading" @click="handleGenerateCode">
                生成
              </wd-button>
            </view>
          </wd-form-item>
          <wd-form-item title="方案名称" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" clearable placeholder="请输入方案名称" />
          </wd-form-item>
          <yd-form-picker
            v-model="formData.type"
            label="盘点类型"
            label-width="220rpx"
            prop="type"
            :dict-type="DICT_TYPE.MES_WM_STOCK_TAKING_TYPE"
            placeholder="请选择盘点类型"
          />
          <wd-form-item
            v-if="isDynamicType"
            title="开始时间"
            title-width="220rpx"
            prop="startTime"
            is-link
            placeholder="请选择开始时间"
            :value="formatDateTime(formData.startTime)"
            @click="pickerVisible.startTime = true"
          />
          <wd-datetime-picker
            v-model:visible="pickerVisible.startTime"
            :model-value="formData.startTime ?? ''"
            title="请选择开始时间"
            type="datetime"
            @update:model-value="formData.startTime = $event === '' ? undefined : $event"
          />
          <wd-form-item
            v-if="isDynamicType"
            title="结束时间"
            title-width="220rpx"
            prop="endTime"
            is-link
            placeholder="请选择结束时间"
            :value="formatDateTime(formData.endTime)"
            @click="pickerVisible.endTime = true"
          />
          <wd-datetime-picker
            v-model:visible="pickerVisible.endTime"
            :model-value="formData.endTime ?? ''"
            title="请选择结束时间"
            type="datetime"
            @update:model-value="formData.endTime = $event === '' ? undefined : $event"
          />
          <wd-form-item title="是否盲盘" title-width="220rpx" prop="blindFlag" center>
            <wd-switch v-model="formData.blindFlag" />
          </wd-form-item>
          <wd-form-item title="冻结库存" title-width="220rpx" prop="frozen" center>
            <wd-switch v-model="formData.frozen" />
          </wd-form-item>
          <wd-form-item v-if="formData.id" title="状态" title-width="220rpx">
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="formData.status" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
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

      <view v-if="formData.id" class="px-24rpx">
        <PlanParamList :plan-id="formData.id" :readonly="!canMaintainParams" />
      </view>
      <view class="h-180rpx" />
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
