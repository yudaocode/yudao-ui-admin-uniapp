<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'

import { getSalaryTaxRuleList } from '@/api/hrm/salary/config/tax-rule'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
}>(), {
  label: '计税规则',
  labelWidth: '180rpx',
  placeholder: '请选择计税规则',
  prop: '',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const taxRuleColumns = ref<{ label: string, value: number }[]>([])
const taxRuleId = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value),
})

/** 加载计税规则选项 */
async function loadTaxRuleList() {
  const taxRules = await getSalaryTaxRuleList()
  taxRuleColumns.value = taxRules
    .filter(item => item.id != null)
    .map(item => ({
      label: item.name,
      value: item.id!,
    }))
}

/** 初始化 */
onMounted(loadTaxRuleList)
</script>

<template>
  <yd-form-picker
    v-model="taxRuleId"
    :label="label"
    :label-width="labelWidth"
    :prop="prop || undefined"
    :columns="taxRuleColumns"
    :placeholder="placeholder"
  />
</template>
