<!-- 印章新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { OaSealSaveReqVO } from '@/api/oa/seal'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createSeal, getSeal, updateSeal } from '@/api/oa/seal'
import DeptFormPicker from '@/components/system-select/dept-form-picker.vue'
import UserFormPicker from '@/components/system-select/user-form-picker.vue'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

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
const title = computed(() => `${props.id ? '编辑' : '新增'}印章`)
const formLoading = ref(false)
const formData = ref<Partial<OaSealSaveReqVO>>({
  id: undefined,
  deptId: undefined,
  name: '',
  type: undefined,
  category: undefined,
  keeperUserId: undefined,
  keeperDeptId: undefined,
  status: 0,
  picUrl: '',
  sort: 0,
  remark: '',
})
const purchaseVisible = ref(false) // 购买时间选择器显示状态
const enableVisible = ref(false) // 启用时间选择器显示状态
const disableVisible = ref(false) // 停用时间选择器显示状态
const formSchema = createFormSchema({
  deptId: [{ required: true, message: '所属部门不能为空' }],
  name: [{ required: true, message: '印章名称不能为空' }, { max: 128 }],
  type: [{ required: true, message: '印章类型不能为空' }],
  keeperUserId: [{ required: true, message: '保管人不能为空' }],
  keeperDeptId: [{ required: true, message: '保管部门不能为空' }],
  status: [{ required: true, message: '印章状态不能为空' }],
  sort: [{ required: true, message: '显示顺序不能为空' }],
  remark: [{ max: 500 }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-oa/seal/info/index')
}

/** 加载印章详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    formData.value = await getSeal(id)
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }

  formLoading.value = true
  try {
    const data = formData.value as OaSealSaveReqVO
    if (formData.value.id) {
      await updateSeal(data)
      toast.success('修改成功')
    } else {
      await createSeal(data)
      toast.success('新增成功')
    }
    uni.$emit('oa:seal:reload')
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
          <DeptFormPicker v-model="formData.deptId" label="所属部门" label-width="220rpx" prop="deptId" placeholder="请选择所属部门" />
          <wd-form-item title="印章名称" title-width="220rpx" prop="name">
            <wd-input
              v-model="formData.name"
              clearable
              :maxlength="128"
              placeholder="请输入印章名称"
            />
          </wd-form-item>
          <yd-form-picker
            v-model="formData.type"
            label="印章类型"
            label-width="220rpx"
            prop="type"
            :dict-type="DICT_TYPE.OA_SEAL_TYPE"
            placeholder="请选择印章类型"
          />
          <yd-form-picker
            v-model="formData.category"
            label="印章分类"
            label-width="220rpx"
            prop="category"
            :dict-type="DICT_TYPE.OA_SEAL_CATEGORY"
            placeholder="请选择印章分类"
          />
          <UserFormPicker v-model="formData.keeperUserId" label="保管人" label-width="220rpx" prop="keeperUserId" placeholder="请选择保管人" />
          <DeptFormPicker v-model="formData.keeperDeptId" label="保管部门" label-width="220rpx" prop="keeperDeptId" placeholder="请选择保管部门" />
          <yd-form-picker
            v-model="formData.status"
            label="印章状态"
            label-width="220rpx"
            prop="status"
            :dict-type="DICT_TYPE.OA_SEAL_STATUS"
            placeholder="请选择印章状态"
          />
          <wd-form-item title="购买时间" title-width="220rpx" prop="purchaseTime">
            <view class="flex items-center justify-end gap-12rpx" @click="purchaseVisible = true">
              <text class="text-28rpx" :class="formData.purchaseTime == null ? 'text-[#999]' : 'text-[#333]'">
                {{ formData.purchaseTime == null ? '请选择购买时间' : formatDateTime(formData.purchaseTime) }}
              </text>
              <text v-if="formData.purchaseTime != null" class="shrink-0 text-26rpx text-[#1677ff]" @click.stop="formData.purchaseTime = undefined">
                清除
              </text>
            </view>
          </wd-form-item>
          <wd-form-item title="启用时间" title-width="220rpx" prop="enableTime">
            <view class="flex items-center justify-end gap-12rpx" @click="enableVisible = true">
              <text class="text-28rpx" :class="formData.enableTime == null ? 'text-[#999]' : 'text-[#333]'">
                {{ formData.enableTime == null ? '请选择启用时间' : formatDateTime(formData.enableTime) }}
              </text>
              <text v-if="formData.enableTime != null" class="shrink-0 text-26rpx text-[#1677ff]" @click.stop="formData.enableTime = undefined">
                清除
              </text>
            </view>
          </wd-form-item>
          <wd-form-item title="停用时间" title-width="220rpx" prop="disableTime">
            <view class="flex items-center justify-end gap-12rpx" @click="disableVisible = true">
              <text class="text-28rpx" :class="formData.disableTime == null ? 'text-[#999]' : 'text-[#333]'">
                {{ formData.disableTime == null ? '请选择停用时间' : formatDateTime(formData.disableTime) }}
              </text>
              <text v-if="formData.disableTime != null" class="shrink-0 text-26rpx text-[#1677ff]" @click.stop="formData.disableTime = undefined">
                清除
              </text>
            </view>
          </wd-form-item>
          <wd-form-item title="印章照片" title-width="220rpx" prop="picUrl">
            <yd-upload-img v-model="formData.picUrl" directory="oa/seal" />
          </wd-form-item>
          <wd-form-item title="显示顺序" title-width="220rpx" prop="sort">
            <wd-input-number
              v-model="formData.sort"
              :min="0"
              :precision="0"
            />
          </wd-form-item>
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea
              v-model="formData.remark"
              clearable
              :maxlength="500"
              show-word-limit
              placeholder="请输入备注"
            />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
      <wd-datetime-picker
        v-model:visible="purchaseVisible"
        :model-value="formData.purchaseTime ?? ''"
        type="datetime"
        title="购买时间"
        @update:model-value="formData.purchaseTime = $event === '' ? undefined : $event"
      />
      <wd-datetime-picker
        v-model:visible="enableVisible"
        :model-value="formData.enableTime ?? ''"
        type="datetime"
        title="启用时间"
        @update:model-value="formData.enableTime = $event === '' ? undefined : $event"
      />
      <wd-datetime-picker
        v-model:visible="disableVisible"
        :model-value="formData.disableTime ?? ''"
        type="datetime"
        title="停用时间"
        @update:model-value="formData.disableTime = $event === '' ? undefined : $event"
      />
    </view>

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <wd-button
        type="primary"
        block
        :loading="formLoading"
        @click="handleSubmit"
      >
        保存
      </wd-button>
    </view>
  </view>
</template>
