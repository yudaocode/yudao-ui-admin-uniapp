<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { HrmEmployeeCertificateRespVO, HrmEmployeeCertificateSaveReqVO } from '@/api/hrm/employee/certificate'

import { computed, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  createEmployeeCertificate,
  updateEmployeeCertificate,
} from '@/api/hrm/employee/certificate'
import { formatDate } from '@/utils/date'
import { createFormSchema } from '@/utils/wot'

const emit = defineEmits<{ success: [] }>()
const toast = useToast()
const visible = ref(false)
const title = computed(() => formData.value.id ? '修改证书' : '新增证书')
const formLoading = ref(false)
const startVisible = ref(false)
const endVisible = ref(false)
const issuingVisible = ref(false)
const formRef = ref<FormInstance>()
const formData = ref<HrmEmployeeCertificateSaveReqVO>({ sort: 1 })
const formSchema = createFormSchema({
  name: [{ required: true, message: '证书名称不能为空' }],
})

/** 打开弹窗 */
function open(employeeId: number, row?: HrmEmployeeCertificateRespVO) {
  visible.value = true
  formData.value = {
    sort: 1,
    employeeId,
    ...row,
  }
}

/** 提交表单 */
async function handleSubmit() {
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    if (formData.value.id) {
      await updateEmployeeCertificate(formData.value)
    } else {
      await createEmployeeCertificate(formData.value)
    }
    toast.success('保存成功')
    visible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <wd-popup v-model="visible" position="bottom" :z-index="11" root-portal closable safe-area-inset-bottom @close="visible = false">
    <scroll-view scroll-y class="box-border max-h-80vh w-full px-32rpx pb-32rpx pt-24rpx">
      <view class="mb-24rpx text-center text-32rpx text-[#333] font-semibold">
        {{ title }}
      </view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="证书名称" title-width="200rpx" prop="name">
            <wd-input v-model="formData.name" clearable placeholder="请输入证书名称" :maxlength="255" />
          </wd-form-item>
          <wd-form-item title="证书级别" title-width="200rpx" prop="level">
            <wd-input v-model="formData.level" clearable placeholder="请输入证书级别" :maxlength="64" />
          </wd-form-item>
          <wd-form-item title="证书编码" title-width="200rpx" prop="no">
            <wd-input v-model="formData.no" clearable placeholder="请输入证书编码" :maxlength="128" />
          </wd-form-item>
          <wd-form-item title="有效开始" title-width="200rpx" prop="startTime" center>
            <view class="w-full" @click="startVisible = true">
              <wd-input :model-value="formatDate(formData.startTime)" readonly align-right placeholder="请选择" />
            </view>
          </wd-form-item>
          <wd-datetime-picker v-model:visible="startVisible" root-portal :model-value="formData.startTime ?? ''" type="date" title="有效开始日期" @update:model-value="formData.startTime = $event === '' ? undefined : $event" />
          <wd-form-item title="有效结束" title-width="200rpx" prop="endTime" center>
            <view class="w-full" @click="endVisible = true">
              <wd-input :model-value="formatDate(formData.endTime)" readonly align-right placeholder="请选择" />
            </view>
          </wd-form-item>
          <wd-datetime-picker v-model:visible="endVisible" root-portal :model-value="formData.endTime ?? ''" type="date" title="有效结束日期" @update:model-value="formData.endTime = $event === '' ? undefined : $event" />
          <wd-form-item title="发证机构" title-width="200rpx" prop="issuingAuthority">
            <wd-input v-model="formData.issuingAuthority" clearable placeholder="请输入发证机构" :maxlength="255" />
          </wd-form-item>
          <wd-form-item title="发证日期" title-width="200rpx" prop="issuingTime" center>
            <view class="w-full" @click="issuingVisible = true">
              <wd-input :model-value="formatDate(formData.issuingTime)" readonly align-right placeholder="请选择" />
            </view>
          </wd-form-item>
          <wd-datetime-picker v-model:visible="issuingVisible" root-portal :model-value="formData.issuingTime ?? ''" type="date" title="发证日期" @update:model-value="formData.issuingTime = $event === '' ? undefined : $event" />
          <wd-form-item title="备注" title-width="200rpx" prop="remark">
            <wd-input v-model="formData.remark" clearable placeholder="请输入备注" :maxlength="500" />
          </wd-form-item>
          <wd-form-item title="排序" title-width="200rpx" prop="sort">
            <wd-input-number v-model="formData.sort" allow-null :min="0" :precision="0" />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
      <view class="mt-32rpx">
        <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
          保存
        </wd-button>
      </view>
    </scroll-view>
  </wd-popup>
</template>
