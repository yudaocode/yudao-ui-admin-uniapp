<!-- 还车申请新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { OaVehicleApplyRespVO } from '@/api/oa/vehicle/apply'
import type { OaVehicleReturnSaveReqVO } from '@/api/oa/vehicle/return'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getVehicleApply } from '@/api/oa/vehicle/apply'
import { createVehicleReturn, getVehicleReturn, updateVehicleReturn } from '@/api/oa/vehicle/return'
import { delay, navigateBackPlus } from '@/utils'
import VehicleApplyPicker from '@/pages-oa/vehicle/apply/components/vehicle-apply-picker.vue'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: number | string
  applyId?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}还车申请`)
const formLoading = ref(false) // 表单提交状态
const formData = ref<Partial<OaVehicleReturnSaveReqVO>>({
  id: undefined,
  applyId: undefined,
  startLocation: '',
  reason: '',
  passenger: '',
  returnLocation: '',
  remark: '',
  fileUrls: [],
}) // 表单数据
const startTimeVisible = ref(false) // 实际出车时间选择器显示状态
const returnTimeVisible = ref(false) // 实际回车时间选择器显示状态
const formSchema = createFormSchema({
  applyId: [{ required: true, message: '用车申请不能为空' }],
  startLocation: [{ required: true, message: '实际出车地点不能为空' }, { max: 255 }],
  reason: [{ required: true, message: '用车事由不能为空' }, { max: 500 }],
  passenger: [{ max: 500 }],
  returnLocation: [{ required: true, message: '实际回车地点不能为空' }, { max: 255 }],
  remark: [{ max: 500 }],
}) // 表单校验规则
const formRef = ref<FormInstance>() // 表单组件引用
const applyPickerVisible = ref(false) // 用车申请选择弹窗显示状态
const selectedApplyLabel = ref('') // 已选用车申请回显

/** 打开用车申请选择弹窗 */
function openApplyPicker() {
  applyPickerVisible.value = true
}

/** 选择用车申请：带入计划出车信息，还车人可按实际行程修改 */
function handleApplySelect(item: OaVehicleApplyRespVO) {
  formData.value.applyId = item.id
  selectedApplyLabel.value = `${item.no || `用车申请 #${item.id}`}${item.vehicleNo ? `（${item.vehicleNo}）` : ''}`
  formData.value.actualStartTime = item.startTime
  formData.value.startLocation = item.startLocation || ''
  formData.value.reason = item.reason || ''
  formData.value.passenger = item.passenger || ''
  applyPickerVisible.value = false
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-oa/vehicle/return/index')
}

/** 加载还车申请详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getVehicleReturn(id)
    if (!data) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    selectedApplyLabel.value = `${data.applyNo || `用车申请 #${data.applyId}`}${data.vehicleNo ? `（${data.vehicleNo}）` : ''}`
    formData.value = data
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 从用车申请详情跳入时，带出并回显用车申请 */
async function initFromApply() {
  const applyId = parseId(props.applyId)
  if (props.id != null || !applyId) {
    return
  }
  const apply = await getVehicleApply(applyId)
  if (!apply) {
    toast.warning('记录不存在或已删除')
    return delay(handleBack)
  }
  formData.value.applyId = apply.id
  selectedApplyLabel.value = `${apply.no || `用车申请 #${apply.id}`}${apply.vehicleNo ? `（${apply.vehicleNo}）` : ''}`
  formData.value.actualStartTime = apply.startTime
  formData.value.startLocation = apply.startLocation || ''
  formData.value.reason = apply.reason || ''
  formData.value.passenger = apply.passenger || ''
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
  if (formData.value.actualStartTime == null) {
    toast.warning('请选择实际出车时间')
    return
  }
  if (formData.value.actualReturnTime == null) {
    toast.warning('请选择实际回车时间')
    return
  }

  formLoading.value = true
  try {
    const data = formData.value as OaVehicleReturnSaveReqVO
    if (formData.value.id) {
      await updateVehicleReturn(data)
      toast.success('修改成功')
    } else {
      await createVehicleReturn(data)
      toast.success('保存成功')
    }
    uni.$emit('oa:vehicle-return:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(() => Promise.all([getDetail(), initFromApply()]))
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
          <wd-form-item title="用车申请" title-width="200rpx" prop="applyId">
            <view class="flex items-center justify-end gap-12rpx" @click="openApplyPicker">
              <text class="text-28rpx" :class="selectedApplyLabel ? 'text-[#333]' : 'text-[#999]'">
                {{ selectedApplyLabel || '请选择用车申请' }}
              </text>
              <wd-icon name="arrow-right" size="26rpx" color="#999" />
            </view>
          </wd-form-item>
          <wd-form-item title="实际出车时间" title-width="200rpx" prop="actualStartTime">
            <view class="flex items-center justify-end gap-12rpx" @click="startTimeVisible = true">
              <text class="text-28rpx" :class="formData.actualStartTime == null ? 'text-[#999]' : 'text-[#333]'">
                {{ formData.actualStartTime == null ? '请选择实际出车时间' : formatDateTime(formData.actualStartTime) }}
              </text>
              <text v-if="formData.actualStartTime != null" class="shrink-0 text-26rpx text-[#1677ff]" @click.stop="formData.actualStartTime = undefined">
                清除
              </text>
            </view>
          </wd-form-item>
          <wd-form-item title="实际出车地点" title-width="200rpx" prop="startLocation">
            <wd-input
              v-model="formData.startLocation"
              clearable
              :maxlength="255"
              placeholder="请输入实际出车地点"
            />
          </wd-form-item>
          <wd-form-item title="用车事由" title-width="200rpx" prop="reason">
            <wd-textarea
              v-model="formData.reason"
              clearable
              :maxlength="500"
              show-word-limit
              placeholder="请输入用车事由"
            />
          </wd-form-item>
          <wd-form-item title="随行人" title-width="200rpx" prop="passenger">
            <wd-input
              v-model="formData.passenger"
              clearable
              :maxlength="500"
              placeholder="请输入随行人"
            />
          </wd-form-item>
          <wd-form-item title="实际回车时间" title-width="200rpx" prop="actualReturnTime">
            <view class="flex items-center justify-end gap-12rpx" @click="returnTimeVisible = true">
              <text class="text-28rpx" :class="formData.actualReturnTime == null ? 'text-[#999]' : 'text-[#333]'">
                {{ formData.actualReturnTime == null ? '请选择实际回车时间' : formatDateTime(formData.actualReturnTime) }}
              </text>
              <text v-if="formData.actualReturnTime != null" class="shrink-0 text-26rpx text-[#1677ff]" @click.stop="formData.actualReturnTime = undefined">
                清除
              </text>
            </view>
          </wd-form-item>
          <wd-form-item title="回车地点" title-width="200rpx" prop="returnLocation">
            <wd-input
              v-model="formData.returnLocation"
              clearable
              :maxlength="255"
              placeholder="请输入回车地点"
            />
          </wd-form-item>
          <wd-form-item title="备注" title-width="200rpx" prop="remark">
            <wd-textarea
              v-model="formData.remark"
              clearable
              :maxlength="500"
              show-word-limit
              placeholder="请输入备注"
            />
          </wd-form-item>
          <wd-form-item title="附件" title-width="200rpx" prop="fileUrls">
            <yd-upload-file v-model="formData.fileUrls" :max-number="5" directory="oa/vehicle-return" />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
      <wd-datetime-picker
        v-model:visible="startTimeVisible"
        :model-value="formData.actualStartTime ?? ''"
        type="datetime"
        title="实际出车时间"
        @update:model-value="formData.actualStartTime = $event === '' ? undefined : $event"
      />
      <wd-datetime-picker
        v-model:visible="returnTimeVisible"
        :model-value="formData.actualReturnTime ?? ''"
        type="datetime"
        title="实际回车时间"
        @update:model-value="formData.actualReturnTime = $event === '' ? undefined : $event"
      />
    </view>

    <!-- 用车申请选择弹窗 -->
    <VehicleApplyPicker v-model="applyPickerVisible" :selected-id="formData.applyId" @select="handleApplySelect" />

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
