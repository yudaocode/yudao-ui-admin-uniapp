<script lang="ts" setup>
import type { AjExcelParamConfig } from '@/pages-report/ajreport/utils'
import dayjs from 'dayjs'
import { computed, ref } from 'vue'
import { AJ_EXCEL_PARAM_TYPE } from '@/pages-report/ajreport/utils'

const props = defineProps<{
  label: string
  modelValue?: any // 日期为 YYYY-MM-DD，日期时间为 YYYY-MM-DD HH:mm:ss，多选为数组，其余为文本；null 为模板里的 NULL
  setting?: AjExcelParamConfig
}>()

const emit = defineEmits<{
  'update:modelValue': [value: any]
}>()

const DATE_MIN = dayjs('1990-01-01').valueOf() // 报表常查历史数据，放宽默认的 10 年范围

const dateVisible = ref(false)
const paramType = computed(() => props.setting?.type) // 控件类型
const options = computed(() => props.setting?.options ?? [])
const multiple = computed(() => !!props.setting?.multiple) // 下拉多选
const isDateType = computed(() => paramType.value === AJ_EXCEL_PARAM_TYPE.DATE || paramType.value === AJ_EXCEL_PARAM_TYPE.DATETIME)
const isSelectType = computed(() => paramType.value === AJ_EXCEL_PARAM_TYPE.SELECT && !!props.setting?.options)
const dateTimestamp = computed(() => {
  const value = props.modelValue ? dayjs(props.modelValue) : undefined
  return value?.isValid() ? value.valueOf() : Date.now()
}) // 选择器要求有值：没有值或无法解析时从当前时间开始选

/** 选中日期：按源的格式转成文本提交 */
function handleDateConfirm({ value }: { value: number }) {
  const format = paramType.value === AJ_EXCEL_PARAM_TYPE.DATE ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'
  emit('update:modelValue', dayjs(value).format(format))
}
</script>

<template>
  <!-- 查询参数的一个控件：按 Excel 查看设置显示日期、日期时间、下拉（可多选）、数字或文本；没有设置时为文本框 -->
  <view class="yd-search-form-item">
    <template v-if="isDateType">
      <view class="yd-search-form-label">
        {{ label }}
      </view>
      <view class="flex items-center justify-between rounded-12rpx bg-[#f7f8fa] p-24rpx" @click="dateVisible = true">
        <text class="text-28rpx" :class="modelValue ? 'text-[#333]' : 'text-[#999]'">
          {{ modelValue || '请选择' }}
        </text>
        <wd-icon v-if="modelValue" name="close-circle" size="32rpx" color="#999" @click.stop="emit('update:modelValue', null)" />
        <wd-icon v-else name="arrow-right" size="32rpx" color="#666" />
      </view>
      <wd-datetime-picker
        v-model:visible="dateVisible"
        :model-value="dateTimestamp"
        :type="paramType === AJ_EXCEL_PARAM_TYPE.DATE ? 'date' : 'datetime'"
        :min-date="DATE_MIN"
        :title="label"
        @confirm="handleDateConfirm"
      />
    </template>
    <yd-search-picker
      v-else-if="isSelectType && multiple"
      type="checkbox"
      :model-value="Array.isArray(modelValue) ? modelValue : undefined"
      :label="label"
      :columns="options"
      filterable
      @update:model-value="emit('update:modelValue', $event)"
    />
    <yd-search-picker
      v-else-if="isSelectType"
      :model-value="modelValue ?? undefined"
      :label="label"
      :columns="options"
      all-option
      all-label="不限"
      filterable
      @update:model-value="emit('update:modelValue', $event)"
    />
    <template v-else>
      <view class="yd-search-form-label">
        {{ label }}
      </view>
      <wd-input
        :model-value="modelValue == null ? '' : String(modelValue)"
        :type="paramType === AJ_EXCEL_PARAM_TYPE.NUMBER ? 'digit' : 'text'"
        :placeholder="`请输入${label}`"
        clearable
        @update:model-value="emit('update:modelValue', $event)"
      />
    </template>
  </view>
</template>
