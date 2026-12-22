<!-- 结算账户新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { ErpAccountSaveReqVO } from '@/api/erp/finance/account'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createAccount, getAccount, updateAccount } from '@/api/erp/finance/account'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ id?: number }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}结算账户`)
const formLoading = ref(false)
const formData = ref<ErpAccountSaveReqVO>({
  id: undefined,
  name: '',
  no: '',
  remark: '',
  status: CommonStatusEnum.ENABLE,
  sort: 0,
})
const formRef = ref<FormInstance>()
const formSchema = createFormSchema({
  name: [{ required: true, message: '账户名称不能为空' }],
  status: [{ required: true, message: '账户状态不能为空' }],
  sort: [{ required: true, message: '排序不能为空' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-erp/finance/account/index')
}

/** 加载结算账户详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getAccount(id)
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
      await updateAccount(formData.value)
      toast.success('修改成功')
    } else {
      await createAccount(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('erp:account:reload')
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

    <!-- 表单 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="账户名称" title-width="180rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入账户名称" clearable />
          </wd-form-item>
          <wd-form-item title="账户编码" title-width="180rpx" prop="no">
            <wd-input v-model="formData.no" placeholder="请输入账户编码" clearable />
          </wd-form-item>
          <wd-form-item title="账户状态" title-width="180rpx" prop="status" center>
            <wd-switch
              v-model="formData.status"
              :active-value="CommonStatusEnum.ENABLE"
              :inactive-value="CommonStatusEnum.DISABLE"
            />
          </wd-form-item>
          <wd-form-item title="排序" title-width="180rpx" prop="sort">
            <wd-input-number v-model="formData.sort" :min="0" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="180rpx" prop="remark">
            <wd-textarea
              v-model="formData.remark"
              placeholder="请输入备注"
              :maxlength="200"
              show-word-limit
              clearable
            />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>

      <!-- 底部留白：避免内容被固定操作栏遮挡 -->
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
