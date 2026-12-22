<!-- 客户限制配置新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { CrmCustomerLimitConfigSaveReqVO } from '@/api/crm/customer/limit-config'
import type { DeptSimpleRespVO } from '@/api/system/dept'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  createCustomerLimitConfig,
  getCustomerLimitConfig,
  updateCustomerLimitConfig,
} from '@/api/crm/customer/limit-config'
import { getSimpleDeptList } from '@/api/system/dept'
import UserFormPicker from '@/components/system-select/user-form-picker.vue'
import { delay, navigateBackPlus } from '@/utils'
import { LimitConfType } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { handleTree } from '@/utils/tree'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: number | any
  type?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}配置`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const deptTree = ref<DeptSimpleRespVO[]>([])
const formData = ref<CrmCustomerLimitConfigSaveReqVO>({
  // 新增时按 type 入参区分限额类型；编辑时由详情覆盖
  type: Number(props.type) || LimitConfType.CUSTOMER_QUANTITY_LIMIT,
  userIds: [],
  deptIds: [],
  maxCount: undefined,
  dealCountEnabled: false,
})
const maxCountLabel = computed(() => formData.value.type === LimitConfType.CUSTOMER_QUANTITY_LIMIT ? '拥有客户数上限' : '锁定客户数上限')
const formSchema = createFormSchema({
  maxCount: [{ required: true, message: '数量上限不能为空' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载部门树 */
async function loadDeptTree() {
  deptTree.value = handleTree(await getSimpleDeptList())
}

/** 加载客户限制配置详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getCustomerLimitConfig(id)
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
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateCustomerLimitConfig(formData.value)
      toast.success('修改成功')
    } else {
      await createCustomerLimitConfig(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('crm:customer-limit-config:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await Promise.all([
    loadDeptTree(),
    getDetail(),
  ])
})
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
          <UserFormPicker
            v-model="formData.userIds"
            label="适用人群"
            label-width="220rpx"
            prop="userIds"
            placeholder="请选择适用人群"
            type="checkbox"
          />
          <yd-tree-select
            v-model="formData.deptIds"
            :data="deptTree"
            multiple
            show-checkbox
            filterable
            show-toolbar
            label="适用部门"
            prop="deptIds"
            label-width="220rpx"
            placeholder="请选择适用部门"
          />
          <wd-form-item :title="maxCountLabel" title-width="220rpx" prop="maxCount">
            <wd-input
              v-model.number="formData.maxCount"
              type="number"
              clearable
              placeholder="请输入数量上限"
            />
          </wd-form-item>
          <wd-form-item
            v-if="formData.type === LimitConfType.CUSTOMER_QUANTITY_LIMIT"
            title="成交客户占用"
            title-width="220rpx"
            prop="dealCountEnabled"
            center
          >
            <wd-switch v-model="formData.dealCountEnabled" />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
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
