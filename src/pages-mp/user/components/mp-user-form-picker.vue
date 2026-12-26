<script lang="ts" setup>
import type { MpUserRespVO } from '@/api/mp/user'

import { computed, ref, watch } from 'vue'

import { getUser } from '@/api/mp/user'

import MpUserPicker from './mp-user-picker.vue'

const props = withDefaults(defineProps<{
  modelValue?: number
  accountId?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
}>(), {
  label: '用户',
  labelWidth: '220rpx',
  placeholder: '请选择用户',
  prop: '',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [user: MpUserRespVO | undefined]
}>()

const pickerRef = ref<InstanceType<typeof MpUserPicker>>()
const selectedUser = ref<MpUserRespVO>()
const displayValue = computed(() => {
  if (selectedUser.value) {
    return selectedUser.value.nickname || selectedUser.value.openid
  }
  return props.modelValue ? String(props.modelValue) : ''
})

/** 打开选择器 */
function handleOpen() {
  if (props.disabled || !props.accountId) {
    return
  }
  pickerRef.value?.open(selectedUser.value)
}

/** 选择用户 */
function handleConfirm(users: MpUserRespVO[]) {
  const user = users[0]
  if (!user || user.id == null) {
    return
  }
  selectedUser.value = user
  emit('update:modelValue', user.id)
  emit('change', user)
}

/** 加载用户回显 */
async function resolveUser(id?: number) {
  if (id == null) {
    selectedUser.value = undefined
    return
  }
  if (selectedUser.value?.id === id) {
    return
  }
  try {
    selectedUser.value = await getUser(id)
  } catch {
    selectedUser.value = undefined
  }
}

/** 格式化用户编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  if (currentValue == null) {
    return ''
  }
  if (selectedUser.value?.id === currentValue) {
    return selectedUser.value.nickname || selectedUser.value.openid || String(currentValue)
  }
  return String(currentValue)
}

watch(
  () => props.modelValue,
  value => resolveUser(value),
  { immediate: true },
)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <wd-form-item
    :title="label"
    :title-width="labelWidth"
    :prop="prop || undefined"
    :is-link="!disabled"
    :value="displayValue"
    :placeholder="placeholder"
    @click="handleOpen"
  />

  <MpUserPicker ref="pickerRef" :account-id="accountId" @confirm="handleConfirm" />
</template>
