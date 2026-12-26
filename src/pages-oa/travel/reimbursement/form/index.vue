<!-- 差旅报销新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { OaTravelApplyRespVO } from '@/api/oa/travel/apply'
import type { OaTravelReimbursementRespVO, OaTravelReimbursementSaveReqVO } from '@/api/oa/travel/reimbursement'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import TravelApplyPicker from '@/pages-oa/travel/apply/components/travel-apply-picker.vue'
import { createTravelReimbursement, getTravelReimbursement, updateTravelReimbursement } from '@/api/oa/travel/reimbursement'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'
import { formatFenToYuan, yuanToFen } from '@/utils/number'

/** 费用明细行：发生日期本地用时间戳承接，提交时直接传给后端 */
interface ExpenseItemRow {
  expenseType?: number
  expenseTime?: Date
  departureCity?: string
  arrivalCity?: string
  price?: number
  description?: string
}

const props = defineProps<{
  id?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}差旅报销`)
const formLoading = ref(false) // 表单提交状态
const formData = ref<Partial<Omit<OaTravelReimbursementSaveReqVO, 'items'>>>({
  id: undefined,
  travelApplyId: undefined,
  reason: '',
  remark: '',
  fileUrls: [],
}) // 表单数据
const dayCount = computed(() => // 出差天数预览，按毫秒向上取整
  formData.value.startTime != null && formData.value.endTime != null && formData.value.endTime > formData.value.startTime
    ? Math.ceil((Number(formData.value.endTime) - Number(formData.value.startTime)) / 86400000)
    : 0)
const startTimeVisible = ref(false) // 开始日期选择器显示状态
const endTimeVisible = ref(false) // 结束日期选择器显示状态
const items = ref<ExpenseItemRow[]>([]) // 费用明细
const totalPrice = computed(() => {
  const totalFen = items.value.reduce((sum, row) => sum + yuanToFen(row.price ?? 0), 0)
  return formatFenToYuan(totalFen)
}) // 报销总金额：按费用明细金额汇总
const formSchema = createFormSchema({
  reason: [{ required: true, message: '出差事由不能为空' }],
}) // 表单校验规则
const formRef = ref<FormInstance>() // 表单组件引用
const itemDateVisible = ref(false) // 费用发生日期选择器显示状态
const editingItemIndex = ref(0) // 当前编辑的费用明细行号
const editingItemDate = ref<Date | ''>('') // 费用发生日期选择器值，空字符串承接未选择

/** 打开费用发生日期选择器 */
function openItemDatePicker(index: number) {
  editingItemIndex.value = index
  editingItemDate.value = items.value[index].expenseTime ?? ''
  itemDateVisible.value = true
}

/** 确认费用发生日期 */
function handleItemDateConfirm({ value }: { value: Date }) {
  items.value[editingItemIndex.value].expenseTime = value
}

/** 添加费用明细 */
function handleAddItem() {
  items.value.push({
    departureCity: '',
    arrivalCity: '',
    description: '',
  })
}

/** 移除费用明细 */
function handleRemoveItem(index: number) {
  items.value.splice(index, 1)
}
const applyPickerVisible = ref(false) // 出差申请选择弹窗显示状态
const selectedApplyNo = ref('') // 已选出差申请单号回显
/** 打开出差申请选择弹窗 */
function openApplyPicker() {
  applyPickerVisible.value = true
}

/** 选择出差申请：带出事由和日期，换选时覆盖回填 */
function handleApplySelect(item: OaTravelApplyRespVO) {
  formData.value.travelApplyId = item.id
  selectedApplyNo.value = item.no || ''
  formData.value.reason = item.reason || ''
  formData.value.startTime = item.startTime
  formData.value.endTime = item.endTime
  applyPickerVisible.value = false
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-oa/travel/reimbursement/index')
}

/** 加载差旅报销详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  let data: OaTravelReimbursementRespVO
  try {
    data = await getTravelReimbursement(id)
  } catch (error) {
    handleBack()
    throw error
  }
  selectedApplyNo.value = data.travelApplyNo || ''
  formData.value = data
  items.value = (data.items || []).map(row => ({
    expenseType: row.expenseType,
    expenseTime: row.expenseTime,
    departureCity: row.departureCity || '',
    arrivalCity: row.arrivalCity || '',
    price: row.price,
    description: row.description || '',
  }))
}

/** 提交表单：保存为草稿，提交审批在详情页操作 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  if (formData.value.startTime == null || formData.value.endTime == null) {
    toast.warning('请选择开始时间和结束时间')
    return
  }
  if (formData.value.endTime < formData.value.startTime) {
    toast.warning('结束时间不能早于开始时间')
    return
  }
  if (!formData.value.fileUrls?.length) {
    toast.warning('请上传报销附件')
    return
  }
  if (items.value.length === 0) {
    toast.warning('请添加费用明细')
    return
  }
  if (items.value.some(row => row.price == null || Number(row.price) < 0)) {
    toast.warning('请填写每行费用金额')
    return
  }

  formLoading.value = true
  try {
    const data = {
      ...formData.value,
      items: items.value.map(row => ({
        expenseType: row.expenseType,
        expenseTime: row.expenseTime,
        departureCity: row.departureCity || undefined,
        arrivalCity: row.arrivalCity || undefined,
        price: row.price,
        description: row.description || undefined,
      })),
    } as OaTravelReimbursementSaveReqVO
    if (formData.value.id) {
      await updateTravelReimbursement(data)
      toast.success('修改成功')
    } else {
      await createTravelReimbursement(data)
      toast.success('保存成功')
    }
    uni.$emit('oa:travel-reimbursement:reload')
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
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="关联出差申请" title-width="220rpx" prop="travelApplyId">
            <view class="flex items-center justify-end gap-12rpx" @click="openApplyPicker">
              <text class="text-28rpx" :class="selectedApplyNo ? 'text-[#333]' : 'text-[#999]'">
                {{ selectedApplyNo || '请选择关联出差申请' }}
              </text>
              <wd-icon name="arrow-right" size="26rpx" color="#999" />
            </view>
          </wd-form-item>
          <wd-form-item title="出差事由" title-width="220rpx" prop="reason">
            <wd-textarea
              v-model="formData.reason"
              clearable
              placeholder="请输入出差事由"
            />
          </wd-form-item>
          <wd-form-item title="开始时间" title-width="220rpx" prop="startTime">
            <view class="flex items-center justify-end gap-12rpx" @click="startTimeVisible = true">
              <text class="text-28rpx" :class="formData.startTime == null ? 'text-[#999]' : 'text-[#333]'">
                {{ formData.startTime == null ? '请选择开始时间' : formatDateTime(formData.startTime) }}
              </text>
              <text v-if="formData.startTime != null" class="shrink-0 text-26rpx text-[#1677ff]" @click.stop="formData.startTime = undefined">
                清除
              </text>
            </view>
          </wd-form-item>
          <wd-form-item title="结束时间" title-width="220rpx" prop="endTime">
            <view class="flex items-center justify-end gap-12rpx" @click="endTimeVisible = true">
              <text class="text-28rpx" :class="formData.endTime == null ? 'text-[#999]' : 'text-[#333]'">
                {{ formData.endTime == null ? '请选择结束时间' : formatDateTime(formData.endTime) }}
              </text>
              <text v-if="formData.endTime != null" class="shrink-0 text-26rpx text-[#1677ff]" @click.stop="formData.endTime = undefined">
                清除
              </text>
            </view>
          </wd-form-item>
          <wd-form-item v-if="dayCount > 0" title="出差天数" title-width="220rpx">
            <text class="text-28rpx text-[#333]">{{ dayCount }} 天</text>
          </wd-form-item>
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea
              v-model="formData.remark"
              clearable
              placeholder="请输入备注"
            />
          </wd-form-item>
          <wd-form-item title="报销附件" title-width="220rpx" prop="fileUrls">
            <yd-upload-file v-model="formData.fileUrls" :max-number="5" directory="oa/travel-reimbursement" />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
      <wd-datetime-picker
        v-model:visible="startTimeVisible"
        :model-value="formData.startTime ?? ''"
        type="datetime"
        title="开始时间"
        @update:model-value="formData.startTime = $event === '' ? undefined : $event"
      />
      <wd-datetime-picker
        v-model:visible="endTimeVisible"
        :model-value="formData.endTime ?? ''"
        type="datetime"
        title="结束时间"
        @update:model-value="formData.endTime = $event === '' ? undefined : $event"
      />

      <!-- 费用明细 -->
      <view class="mt-20rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-16rpx flex items-center justify-between">
          <text class="text-28rpx text-[#333] font-semibold">费用明细</text>
          <wd-button size="small" variant="plain" @click="handleAddItem">
            添加费用
          </wd-button>
        </view>
        <view v-if="items.length === 0" class="py-32rpx text-center text-26rpx text-[#999]">
          暂无费用明细，请点击右上角添加
        </view>
        <view
          v-for="(row, index) in items"
          :key="index"
          class="mb-16rpx rounded-12rpx bg-[#f7f8fa] p-24rpx"
        >
          <view class="mb-8rpx flex items-center justify-between">
            <text class="text-28rpx text-[#333] font-semibold">费用 {{ index + 1 }}</text>
            <wd-icon name="delete" size="32rpx" color="#ee0a24" @click="handleRemoveItem(index)" />
          </view>
          <yd-form-picker
            v-model="row.expenseType"
            label="费用类型"
            label-width="180rpx"
            :dict-type="DICT_TYPE.OA_EXPENSE_TYPE"
            placeholder="请选择费用类型"
          />
          <wd-form-item title="发生日期" title-width="180rpx">
            <view class="flex items-center justify-end gap-12rpx" @click="openItemDatePicker(index)">
              <text class="text-28rpx" :class="row.expenseTime == null ? 'text-[#999]' : 'text-[#333]'">
                {{ row.expenseTime == null ? '请选择发生日期' : formatDate(row.expenseTime) }}
              </text>
            </view>
          </wd-form-item>
          <wd-form-item title="出发地" title-width="180rpx">
            <wd-input
              v-model="row.departureCity"
              clearable
              :maxlength="64"
              placeholder="请输入出发地"
            />
          </wd-form-item>
          <wd-form-item title="到达地" title-width="180rpx">
            <wd-input
              v-model="row.arrivalCity"
              clearable
              :maxlength="64"
              placeholder="请输入到达地"
            />
          </wd-form-item>
          <wd-form-item title="金额（元）" title-width="180rpx">
            <wd-input-number
              v-model="row.price"
              allow-null
              :min="0"
              :precision="2"
              placeholder="请输入金额"
            />
          </wd-form-item>
          <wd-form-item title="费用说明" title-width="180rpx">
            <wd-input
              v-model="row.description"
              clearable
              placeholder="请输入费用说明"
            />
          </wd-form-item>
        </view>
        <view v-if="items.length > 0" class="mt-8rpx text-right text-26rpx text-[#666]">
          报销总金额：<text class="text-[#fa541c] font-semibold">{{ totalPrice }} 元</text>
        </view>
      </view>
      <!-- 费用发生日期共用选择器：editingItemIndex 记录当前编辑的行 -->
      <wd-datetime-picker
        v-model="editingItemDate"
        v-model:visible="itemDateVisible"
        type="date"
        title="发生日期"
        @confirm="handleItemDateConfirm"
      />
    </view>

    <!-- 出差申请选择弹窗 -->
    <TravelApplyPicker v-model="applyPickerVisible" :selected-id="formData.travelApplyId" @select="handleApplySelect" />

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <wd-button
        type="primary"
        block
        :loading="formLoading"
        @click="handleSubmit"
      >
        保存草稿
      </wd-button>
    </view>
  </view>
</template>
