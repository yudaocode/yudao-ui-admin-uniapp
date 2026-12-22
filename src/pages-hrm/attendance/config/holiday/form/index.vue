<!-- 节假日新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { HrmAttendanceHolidaySaveReqVO } from '@/api/hrm/attendance/holiday'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  createAttendanceHoliday,
  getAttendanceHoliday,
  updateAttendanceHoliday,
} from '@/api/hrm/attendance/holiday'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, HrmAttendanceHolidayType } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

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
const title = computed(() => `${props.id ? '编辑' : '新增'}节假日`)
const formLoading = ref(false) // 表单提交状态
const formRef = ref<FormInstance>() // 表单组件引用
const dateVisible = ref(false) // 日期选择器显隐
const formData = ref<HrmAttendanceHolidaySaveReqVO>({
  id: undefined,
  date: undefined,
  type: HrmAttendanceHolidayType.REST,
})
const formSchema = createFormSchema({
  date: [{ required: true, message: '日期不能为空' }],
  type: [{ required: true, message: '日期类型不能为空' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-hrm/attendance/config/holiday/index')
}

/** 加载详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getAttendanceHoliday(id)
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
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }

  formLoading.value = true
  try {
    if (formData.value.id) {
      await updateAttendanceHoliday(formData.value)
      toast.success('修改成功')
    } else {
      await createAttendanceHoliday(formData.value)
      toast.success('新增成功')
    }
    uni.$emit('hrm:attendance:holiday:reload')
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
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单区域 -->
    <view class="pb-160rpx">
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item
            title="日期"
            title-width="180rpx"
            prop="date"
            is-link
            :value="formatDate(formData.date)"
            placeholder="请选择日期"
            @click="dateVisible = true"
          />
          <wd-datetime-picker
            v-model:visible="dateVisible"
            :model-value="formData.date ?? ''"
            title="请选择日期"
            type="date"
            @update:model-value="formData.date = $event === '' ? undefined : $event"
          />
          <yd-form-picker
            v-model="formData.type"
            label="日期类型"
            label-width="180rpx"
            prop="type"
            :dict-type="DICT_TYPE.HRM_ATTENDANCE_HOLIDAY_TYPE"
            placeholder="请选择日期类型"
          />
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
