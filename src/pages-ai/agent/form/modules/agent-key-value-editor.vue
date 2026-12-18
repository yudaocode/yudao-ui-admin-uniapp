<script lang="ts" setup>
import { ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  keyOptions?: string[] // 名称的可选项；不传时自由输入
  secretKeys?: string[] // 值按密码展示的名称；传 ['*'] 表示全部
  keyPlaceholder?: string
  valuePlaceholder?: string
  addText?: string
  max?: number // 最多几行
}>(), {
  keyOptions: undefined,
  secretKeys: () => [],
  keyPlaceholder: '名称',
  valuePlaceholder: '值',
  addText: '添加',
  max: 20,
})

const modelValue = defineModel<Record<string, string>>() // 键值；没有填名称的行不计入，由 validate 拦截
const rows = ref<{ key: string, value: string }[]>([]) // 编辑中的行，保留顺序与空行
const keyPickerVisible = ref(false) // 名称选择面板
const keyPickerIndex = ref(-1) // 正在选择名称的行

/** 行转成键值：名称、值按原样，空名称不计入 */
function toValue() {
  const value: Record<string, string> = {}
  rows.value.forEach((row) => {
    if (row.key) {
      value[row.key] = row.value ?? ''
    }
  })
  return value
}

/** 校验名称：名称、值都没填的行忽略，其余行的名称不能为空、不能重复。返回第一个错误 */
function validate() {
  for (let index = 0; index < rows.value.length; index++) {
    const row = rows.value[index]
    if (!row.key && !row.value) {
      continue
    }
    if (!row.key?.trim()) {
      return `请填写第 ${index + 1} 行的名称，或者删除这一行`
    }
    if (rows.value.findIndex(item => item.key === row.key) !== index) {
      return `名称 ${row.key} 重复，请修改或删除`
    }
  }
  return undefined
}

/** 同步键值 */
function emitValue() {
  modelValue.value = toValue()
}

/** 外部赋值（加载详情、切换类型）时重建行；自己发出的变更不重建，避免打断输入 */
watch(modelValue, (value) => {
  if (JSON.stringify(value ?? {}) === JSON.stringify(toValue())) {
    return
  }
  rows.value = Object.entries(value ?? {}).map(([key, item]) => ({ key, value: item }))
}, { immediate: true, deep: true })

/** 值是否按密码展示 */
function isSecret(key: string) {
  return props.secretKeys.includes('*') || props.secretKeys.includes(key?.trim())
}

/** 添加一行 */
function addRow() {
  rows.value.push({ key: '', value: '' })
}

/** 删除一行 */
function removeRow(index: number) {
  rows.value.splice(index, 1)
  emitValue()
}

/** 打开名称选择 */
function openKeyPicker(index: number) {
  keyPickerIndex.value = index
  keyPickerVisible.value = true
}

/** 选择名称：已被其他行使用的名称不可选 */
function handleKeySelect({ item }: { item: { name: string, disabled?: boolean } }) {
  const row = rows.value[keyPickerIndex.value]
  if (!row || item.disabled) {
    return
  }
  row.key = item.name
  emitValue()
}

/** 名称选择面板的选项 */
function getKeyActions() {
  const current = rows.value[keyPickerIndex.value]
  return (props.keyOptions ?? []).map(option => ({
    name: option,
    disabled: rows.value.some(item => item !== current && item.key === option),
  }))
}

/** 供表单校验调用 */
defineExpose({ validate })
</script>

<template>
  <!-- 键值编辑：一行一组名称、值，用于鉴权请求头、Nacos 连接参数 -->
  <view class="w-full">
    <view
      v-for="(row, index) in rows"
      :key="index"
      class="mb-12rpx rounded-8rpx bg-[#f7f8fa] px-16rpx py-8rpx"
    >
      <view class="flex items-center gap-12rpx">
        <view v-if="keyOptions" class="min-w-0 flex-1 py-12rpx text-26rpx" :class="row.key ? 'text-[#333]' : 'text-[#999]'" @click="openKeyPicker(index)">
          {{ row.key || keyPlaceholder }}
        </view>
        <view v-else class="min-w-0 flex-1">
          <wd-input v-model="row.key" :maxlength="100" no-border :placeholder="keyPlaceholder" @input="emitValue" />
        </view>
        <wd-icon name="delete" size="36rpx" color="#f56c6c" @click="removeRow(index)" />
      </view>
      <view class="border-t border-t-[#ebedf0] border-t-solid">
        <wd-input
          v-model="row.value"
          :maxlength="2000"
          no-border
          :show-password="isSecret(row.key)"
          :placeholder="valuePlaceholder"
          @input="emitValue"
        />
      </view>
    </view>
    <wd-button size="small" variant="plain" :disabled="rows.length >= max" @click="addRow">
      {{ addText }}
    </wd-button>

    <!-- 名称选择 -->
    <wd-action-sheet
      v-if="keyOptions"
      v-model="keyPickerVisible"
      :actions="getKeyActions()"
      cancel-text="取消"
      @select="handleKeySelect"
    />
  </view>
</template>
