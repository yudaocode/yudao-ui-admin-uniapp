<script lang="ts" setup>
import type { FmsAuxiliaryTypeRespVO } from '@/api/fms/config/auxiliary/type'
import type { FmsSubjectRespVO } from '@/api/fms/config/subject'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import AuxiliaryPicker from '@/pages-fms/config/auxiliary/components/auxiliary-picker.vue'
import SubjectFormPicker from '@/pages-fms/config/subject/components/subject-form-picker.vue'
import { FMS_SUBJECT_STATUS } from '@/utils/constants'
import { roundDecimal, sumNumberValue, toOptionalNumber } from '@/utils/number'

/** 凭证模板分录编辑状态 */
interface EntryFormItem {
  digest: string // 摘要内容
  subjectId?: number // 科目编号
  quantity?: number // 数量
  unitPrice?: number // 单价
  debitAmount?: number // 借方金额
  creditAmount?: number // 贷方金额
  auxiliaries: { type?: number, typeId: number, itemId?: number, name?: string }[] // 辅助核算项目
}

const props = defineProps<{
  accountSetId?: number
  modelValue?: EntryFormItem[]
  subjects?: FmsSubjectRespVO[] // 平铺科目列表，用于辅助核算配置与末级校验
  auxiliaryTypes?: FmsAuxiliaryTypeRespVO[] // 辅助核算类别列表，用于显示类别名称
}>()

const emit = defineEmits<{
  'update:modelValue': [value: EntryFormItem[]]
}>()

const toast = useToast()
const items = ref<EntryFormItem[]>([]) // 分录列表
const auxiliaryPickerRef = ref<InstanceType<typeof AuxiliaryPicker>>()
const currentAuxiliary = ref<{ entryIndex: number, typeId: number }>()
const subjectMap = computed(() => new Map((props.subjects || []).map(item => [item.id!, item])))
const parentIdSet = computed(() => new Set((props.subjects || []).map(item => item.parentId))) // 存在子级的科目编号集合
const auxiliaryTypeNameMap = computed(() => new Map((props.auxiliaryTypes || []).map(item => [item.id, item.name])))
const pickerSubjects = computed(() => props.subjects?.map(item => ({
  ...item,
  auxiliaryTypeNames: item.auxiliaryTypeIds?.flatMap(typeId => auxiliaryTypeNameMap.value.get(typeId) || []),
}))) // 补齐辅助核算类别名称，供科目选择器显示辅助核算提示

/** 创建空白分录 */
function createEmptyEntry(): EntryFormItem {
  return {
    digest: '',
    auxiliaries: [],
  }
}

/** 获取科目 */
function getSubject(subjectId?: number) {
  return subjectId ? subjectMap.value.get(subjectId) : undefined
}

/** 获取分录科目的辅助核算类别编号数组 */
function getSubjectAuxiliaryTypeIds(entry: EntryFormItem) {
  return getSubject(entry.subjectId)?.auxiliaryTypeIds || []
}

/** 获取辅助核算类别名称 */
function getAuxiliaryTypeName(typeId: number) {
  return auxiliaryTypeNameMap.value.get(typeId) || '辅助核算'
}

/** 获取分录辅助核算项目 */
function getEntryAuxiliary(entry: EntryFormItem, typeId: number) {
  return entry.auxiliaries.find(item => item.typeId === typeId)
}

/** 添加分录 */
function handleEntryAdd() {
  items.value.push(createEmptyEntry())
}

/** 移除分录 */
function handleEntryRemove(index: number) {
  items.value.splice(index, 1)
}

/** 科目选择确认：回写科目；切换科目时清空数量单价，并重建辅助核算项目，保留已有同类别的选择 */
function handleSubjectConfirm(entry: EntryFormItem, subject?: FmsSubjectRespVO) {
  // 重选同一科目时保留已有数量单价
  if (subject?.id === entry.subjectId) {
    return
  }
  entry.subjectId = subject?.id
  entry.quantity = undefined
  entry.unitPrice = undefined
  entry.auxiliaries = (subject?.auxiliaryTypeIds || []).map((typeId) => {
    const current = entry.auxiliaries.find(item => item.typeId === typeId)
    return current || { typeId }
  })
}

/** 拦截金额变更：Wot 会把单独的负号按最小值提交，改为清空本侧 */
function beforeAmountChange(entry: EntryFormItem, field: 'debitAmount' | 'creditAmount', value: number | string) {
  if (value !== Number.MIN_SAFE_INTEGER) {
    return true
  }
  // 原本为空时绑定值不变，输入框会残留负号，先置 0 再清空让输入框同步显示
  entry[field] = 0
  clearMismatchedQuantity(entry)
  nextTick(() => entry[field] = undefined)
  return false
}

/** 处理借贷金额互斥：本侧提交非 0 金额时才清空对侧 */
function handleAmountChange(entry: EntryFormItem, direction: 'debit' | 'credit') {
  if (direction === 'debit' && entry.debitAmount) {
    entry.creditAmount = undefined
  } else if (direction === 'credit' && entry.creditAmount) {
    entry.debitAmount = undefined
  }
  clearMismatchedQuantity(entry)
}

/** 数量单价与分录金额不符时清空数量单价，移动端没有数量录入，无法自行修正 */
function clearMismatchedQuantity(entry: EntryFormItem) {
  if (!isQuantityValid(entry)) {
    entry.quantity = undefined
    entry.unitPrice = undefined
  }
}

/** 校验分录数量单价：未启用数量核算的科目不能填写；填写时两者都要大于 0，且乘积按分向下截断后等于分录金额 */
function isQuantityValid(entry: EntryFormItem) {
  const quantity = Number(entry.quantity || 0)
  const unitPrice = Number(entry.unitPrice || 0)
  if (getSubject(entry.subjectId)?.quantityAccounting === false) {
    return quantity <= 0 && unitPrice <= 0
  }
  if (quantity === 0 && unitPrice === 0) {
    return true
  }
  const amount = Math.abs(Number(entry.debitAmount || entry.creditAmount || 0))
  // 先消除浮点误差再截断，避免 1 × 1.15 截成 1.14
  return quantity > 0 && unitPrice > 0 && Math.floor(roundDecimal(quantity * unitPrice * 100, 8)) / 100 === amount
}

/** 打开辅助核算选择器 */
function handleOpenAuxiliary(entryIndex: number, typeId: number) {
  currentAuxiliary.value = { entryIndex, typeId }
  auxiliaryPickerRef.value?.open(typeId, getAuxiliaryTypeName(typeId))
}

/** 辅助核算选择确认 */
function handleAuxiliaryConfirm({ typeId, item }: { typeId: number, item: { id?: number, name: string } }) {
  const context = currentAuxiliary.value
  if (!context || context.typeId !== typeId) {
    return
  }
  const entry = items.value[context.entryIndex]
  const auxiliary = getEntryAuxiliary(entry, typeId)
  if (auxiliary) {
    auxiliary.itemId = item.id
    auxiliary.name = item.name
  } else {
    entry.auxiliaries.push({ typeId, itemId: item.id, name: item.name })
  }
  currentAuxiliary.value = undefined
}

/** 校验分录：至少两条，摘要和末级科目必填，借贷金额不能同时填写，数量单价与金额相符，填写金额时借贷平衡 */
function validate() {
  if (items.value.length < 2) {
    toast.warning('凭证模板至少需要两条分录')
    return false
  }
  for (const entry of items.value) {
    if (!entry.digest?.trim()) {
      toast.warning('请填写每条分录的摘要')
      return false
    }
    const subject = getSubject(entry.subjectId)
    if (!subject) {
      toast.warning('请选择每条分录的会计科目')
      return false
    }
    if (parentIdSet.value.has(subject.id!) || subject.status !== FMS_SUBJECT_STATUS.ENABLED) {
      toast.warning(`会计科目“${subject.name}”已停用或不是末级科目，请重新选择`)
      return false
    }
    if (Number(entry.debitAmount || 0) !== 0 && Number(entry.creditAmount || 0) !== 0) {
      toast.warning('同一条分录不能同时填写借方和贷方金额')
      return false
    }
    if (!isQuantityValid(entry)) {
      toast.warning(`会计科目“${subject.name}”的数量单价与金额不符，请重新填写金额`)
      return false
    }
    if (getSubjectAuxiliaryTypeIds(entry).some(typeId => !getEntryAuxiliary(entry, typeId)?.itemId)) {
      toast.warning(`请完整选择“${subject.name}”的辅助核算项目`)
      return false
    }
  }
  const debitTotal = roundDecimal(sumNumberValue(items.value, entry => entry.debitAmount), 2)
  const creditTotal = roundDecimal(sumNumberValue(items.value, entry => entry.creditAmount), 2)
  if (debitTotal !== creditTotal) {
    toast.warning('凭证模板借贷金额不平衡')
    return false
  }
  return true
}

watch(() => props.modelValue, (value) => {
  items.value = Array.isArray(value) ? value : []
}, { immediate: true })

watch(items, (value) => {
  emit('update:modelValue', value)
}, { deep: true })

defineExpose({ validate })
</script>

<template>
  <view class="w-full">
    <view
      v-for="(entry, index) in items"
      :key="index"
      class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
    >
      <!-- 分录标题与删除 -->
      <view class="mb-20rpx flex items-center justify-between gap-16rpx">
        <text class="text-28rpx text-[#333] font-semibold">分录 {{ index + 1 }}</text>
        <wd-button
          v-if="items.length > 1"
          size="small"
          type="danger"
          variant="plain"
          @click="handleEntryRemove(index)"
        >
          删除
        </wd-button>
      </view>

      <!-- 摘要 -->
      <wd-input
        v-model="entry.digest"
        label="摘要"
        label-width="80rpx"
        placeholder="请输入摘要"
        clearable
        :maxlength="500"
      />

      <!-- 会计科目：确认时先与原科目比较再回写，不用 v-model -->
      <SubjectFormPicker
        :model-value="entry.subjectId"
        class="mt-20rpx"
        label="科目"
        label-width="80rpx"
        :account-set-id="accountSetId"
        :subjects="pickerSubjects"
        @confirm="subject => handleSubjectConfirm(entry, subject)"
      />

      <!-- 辅助核算 -->
      <view
        v-for="auxiliaryTypeId in getSubjectAuxiliaryTypeIds(entry)"
        :key="auxiliaryTypeId"
        class="mt-20rpx flex items-center justify-between rounded-8rpx bg-[#f8f8f8] p-16rpx"
        @click="handleOpenAuxiliary(index, auxiliaryTypeId)"
      >
        <text class="text-26rpx text-[#666]">{{ getAuxiliaryTypeName(auxiliaryTypeId) }}</text>
        <view class="flex items-center gap-8rpx">
          <text class="text-26rpx" :class="getEntryAuxiliary(entry, auxiliaryTypeId)?.name ? 'text-[#333]' : 'text-[#999]'">
            {{ getEntryAuxiliary(entry, auxiliaryTypeId)?.name || '请选择' }}
          </text>
          <wd-icon name="arrow-right" size="12px" color="#999" />
        </view>
      </view>

      <!-- 借方金额 -->
      <view class="mt-20rpx flex items-center justify-between rounded-8rpx bg-[#f8f8f8] p-16rpx">
        <text class="text-26rpx text-[#666]">借方金额</text>
        <wd-input-number
          :model-value="entry.debitAmount ?? ''"
          allow-null
          :min="Number.MIN_SAFE_INTEGER"
          :precision="2"
          :immediate-change="false"
          :before-change="value => beforeAmountChange(entry, 'debitAmount', value)"
          @update:model-value="value => entry.debitAmount = toOptionalNumber(value)"
          @change="handleAmountChange(entry, 'debit')"
        />
      </view>

      <!-- 贷方金额 -->
      <view class="mt-20rpx flex items-center justify-between rounded-8rpx bg-[#f8f8f8] p-16rpx">
        <text class="text-26rpx text-[#666]">贷方金额</text>
        <wd-input-number
          :model-value="entry.creditAmount ?? ''"
          allow-null
          :min="Number.MIN_SAFE_INTEGER"
          :precision="2"
          :immediate-change="false"
          :before-change="value => beforeAmountChange(entry, 'creditAmount', value)"
          @update:model-value="value => entry.creditAmount = toOptionalNumber(value)"
          @change="handleAmountChange(entry, 'credit')"
        />
      </view>
    </view>

    <!-- 添加分录 -->
    <wd-button block variant="plain" type="primary" @click="handleEntryAdd">
      添加分录
    </wd-button>

    <!-- 辅助核算项目选择器 -->
    <AuxiliaryPicker ref="auxiliaryPickerRef" :account-set-id="accountSetId" @confirm="handleAuxiliaryConfirm" />
  </view>
</template>
