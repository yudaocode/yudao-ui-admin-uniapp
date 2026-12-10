<!-- 假期设置表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesCalHolidayRespVO, MesCalHolidaySaveReqVO } from '@/api/mes/cal/holiday'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, reactive, ref } from 'vue'

import { getHolidayByDay, saveHoliday } from '@/api/mes/cal/holiday'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesCalHolidayTypeEnum } from '@/utils/constants'
import { formatDateStartTime, formatDateTime, toTimestamp } from '@/utils/date'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ day: string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const formData = reactive<Partial<MesCalHolidayRespVO>>({
  id: undefined,
  day: '',
  type: MesCalHolidayTypeEnum.WORKDAY,
})
const formSchema = createFormSchema({
  day: [{ required: true, message: '日期不能为空' }],
  type: [{ required: true, message: '类型不能为空' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/cal/holiday/index')
}

/** 加载假期详情 */
async function getDetail() {
  if (!props.day) return
  const day = toTimestamp(formatDateStartTime(props.day))
  formLoading.value = true
  try {
    Object.assign(formData, await getHolidayByDay(formatDateStartTime(props.day)), { day })
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求
    await saveHoliday(formData as MesCalHolidaySaveReqVO)
    toast.success('设置成功')
    // 通知列表刷新并返回
    uni.$emit('mes:cal:holiday:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar title="假期设置" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 表单 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item
            title="日期"
            title-width="180rpx"
            prop="day"
            :value="formatDateTime(formData.day) || ''"
            placeholder="请选择日期"
          />
          <yd-form-picker v-model="formData.type" label="类型" label-width="180rpx" prop="type" :dict-type="DICT_TYPE.MES_CAL_HOLIDAY_TYPE" placeholder="请选择类型" />
          <wd-form-item title="备注" title-width="180rpx" prop="remark">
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
