<!-- 回款计划新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { CrmReceivablePlanSaveReqVO } from '@/api/crm/receivable/plan'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createReceivablePlan, getReceivablePlan, updateReceivablePlan } from '@/api/crm/receivable/plan'
import UserFormPicker from '@/components/system-select/user-form-picker.vue'
import ContractFormPicker from '@/pages-crm/contract/components/contract-form-picker.vue'
import CustomerFormPicker from '@/pages-crm/customer/components/customer-form-picker.vue'
import { useUserStore } from '@/store/user'
import { currRoute, delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ id?: number | any }>()
definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const userStore = useUserStore()
const title = computed(() => `${props.id ? '编辑' : '新增'}回款计划`)
const formLoading = ref(false)
const formData = ref<CrmReceivablePlanSaveReqVO & { period?: number }>({
  id: undefined,
  customerId: undefined,
  contractId: undefined,
  period: undefined,
  price: undefined,
  returnTime: undefined,
  remindDays: undefined,
  returnType: undefined,
  ownerUserId: undefined,
  remark: '',
})
const formRef = ref<FormInstance>()
const pickerVisible = ref<Record<string, boolean>>({})
const formSchema = createFormSchema({
  customerId: [{ required: true, message: '客户名称不能为空' }],
  contractId: [{ required: true, message: '合同名称不能为空' }],
  price: [{ required: true, message: '计划回款金额不能为空' }],
  returnTime: [{ required: true, message: '计划回款日期不能为空' }],
  ownerUserId: [{ required: true, message: '负责人不能为空' }],
})

/** 客户变更后清空合同 */
function handleCustomerChange() {
  formData.value.contractId = undefined
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-crm/receivable-plan/index')
}

/** 应用页面预填参数 */
function applyQueryDefaults() {
  if (props.id) {
    return
  }
  const query = currRoute().query
  const idKeys = ['customerId', 'contractId', 'ownerUserId']
  idKeys.forEach((key) => {
    const value = query[key]
    if (value !== undefined && value !== '') {
      (formData.value as Record<string, any>)[key] = parseId(value)
    }
  })
}

/** 加载回款计划详情 */
async function getDetail() {
  if (props.id == null) {
    // 新增时默认负责人为当前登录用户
    if (!formData.value.ownerUserId) {
      const userId = userStore.userInfo?.userId
      if (userId && userId !== -1) {
        formData.value.ownerUserId = userId
      }
    }
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getReceivablePlan(id)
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
      await updateReceivablePlan(formData.value)
      toast.success('修改成功')
    } else {
      await createReceivablePlan(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('crm:receivablePlan:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  applyQueryDefaults()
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

    <!-- 表单区域 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <CustomerFormPicker
            v-model="formData.customerId"
            prop="customerId"
            :disabled="!!props.id"
            @change="handleCustomerChange"
          />
          <ContractFormPicker
            v-model="formData.contractId"
            prop="contractId"
            :disabled="!!props.id || !formData.customerId"
            :customer-id="formData.customerId"
          />
          <wd-form-item v-if="props.id" title="期数" title-width="200rpx" :value="formData.period" />
          <wd-form-item title="计划回款金额" title-width="200rpx" prop="price">
            <wd-input-number v-model="formData.price" :min="0.01" :precision="2" input-type="number" allow-null placeholder="请输入计划回款金额" />
          </wd-form-item>
          <wd-form-item title="计划回款日期" title-width="200rpx" prop="returnTime" is-link placeholder="请选择计划回款日期" :value="formatDate(formData.returnTime)" @click="pickerVisible.returnTime = true" />
          <wd-datetime-picker v-model:visible="pickerVisible.returnTime" :model-value="formData.returnTime ?? ''" title="请选择计划回款日期" type="date" @update:model-value="formData.returnTime = $event === '' ? undefined : $event" />
          <wd-form-item title="提前提醒天数" title-width="200rpx" prop="remindDays">
            <wd-input v-model.number="formData.remindDays" type="number" placeholder="请输入提前提醒天数" clearable />
          </wd-form-item>
          <yd-form-picker v-model="formData.returnType" label="回款方式" prop="returnType" :dict-type="DICT_TYPE.CRM_RECEIVABLE_RETURN_TYPE" placeholder="请选择回款方式" />
          <UserFormPicker v-model="formData.ownerUserId" label="负责人" prop="ownerUserId" placeholder="请选择负责人" :disabled="!!props.id" />
          <wd-form-item title="备注" title-width="200rpx" prop="remark">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="200" show-word-limit clearable />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
    </view>

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
