<!-- 支付应用新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { PayAppSaveReqVO } from '@/api/pay/app'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createApp, getApp, updateApp } from '@/api/pay/app'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}支付应用`)
const formData = ref<PayAppSaveReqVO>({
  id: undefined,
  name: '',
  appKey: '',
  status: CommonStatusEnum.ENABLE,
  remark: '',
  orderNotifyUrl: '',
  refundNotifyUrl: '',
  transferNotifyUrl: '',
})
const formLoading = ref(false)
const formSchema = createFormSchema({
  name: [{ required: true, message: '应用名不能为空' }],
  appKey: [{ required: true, message: '应用标识不能为空' }],
  status: [{ required: true, message: '开启状态不能为空' }],
  orderNotifyUrl: [{ required: true, message: '支付结果回调地址不能为空' }],
  refundNotifyUrl: [{ required: true, message: '退款结果回调地址不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-pay/app/index')
}

/** 加载支付应用详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getApp(id)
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
    const data = { ...formData.value }
    if (formData.value.id) {
      await updateApp(data)
      toast.success('修改成功')
    } else {
      await createApp(data)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('pay:app:reload')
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
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="应用名" title-width="220rpx" prop="name">
            <wd-input
              v-model="formData.name"
              clearable
              placeholder="请输入应用名"
            />
          </wd-form-item>
          <wd-form-item title="应用标识" title-width="220rpx" prop="appKey">
            <wd-input
              v-model="formData.appKey"
              clearable
              placeholder="请输入应用标识"
            />
          </wd-form-item>
          <wd-form-item title="开启状态" title-width="220rpx" prop="status" center>
            <wd-radio-group v-model="formData.status" type="button">
              <wd-radio
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </wd-radio>
            </wd-radio-group>
          </wd-form-item>
          <wd-form-item title="支付回调" title-width="220rpx" prop="orderNotifyUrl">
            <wd-textarea
              v-model="formData.orderNotifyUrl"
              auto-height
              clearable
              placeholder="请输入支付结果回调地址"
            />
          </wd-form-item>
          <wd-form-item title="退款回调" title-width="220rpx" prop="refundNotifyUrl">
            <wd-textarea
              v-model="formData.refundNotifyUrl"
              auto-height
              clearable
              placeholder="请输入退款结果回调地址"
            />
          </wd-form-item>
          <wd-form-item title="转账回调" title-width="220rpx" prop="transferNotifyUrl">
            <wd-textarea
              v-model="formData.transferNotifyUrl"
              auto-height
              clearable
              placeholder="请输入转账结果回调地址"
            />
          </wd-form-item>
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea
              v-model="formData.remark"
              auto-height
              clearable
              placeholder="请输入备注"
            />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
    </view>

    <!-- 底部操作 -->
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
