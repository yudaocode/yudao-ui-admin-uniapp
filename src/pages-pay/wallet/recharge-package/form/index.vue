<!-- 充值套餐新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { WalletRechargePackageSaveReqVO } from '@/api/pay/wallet/recharge-package'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createWalletRechargePackage, getWalletRechargePackage, updateWalletRechargePackage } from '@/api/pay/wallet/recharge-package'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { fenToYuan, yuanToFen } from '@/utils/number'
import { createFormSchema } from '@/utils/wot'

interface RechargePackageFormData extends Omit<WalletRechargePackageSaveReqVO, 'bonusPrice' | 'payPrice'> {
  bonusPrice?: number
  payPrice?: number
}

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
const title = computed(() => `${props.id ? '编辑' : '新增'}充值套餐`)
const formData = ref<RechargePackageFormData>({
  id: undefined,
  name: '',
  payPrice: 0,
  bonusPrice: 0,
  status: CommonStatusEnum.ENABLE,
})
const formLoading = ref(false)
const formSchema = createFormSchema({
  name: [{ required: true, message: '套餐名不能为空' }],
  payPrice: [{ required: true, message: '支付金额不能为空' }],
  bonusPrice: [{ required: true, message: '赠送金额不能为空' }],
  status: [{ required: true, message: '开启状态不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-pay/wallet/recharge-package/index')
}

/** 加载充值套餐详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getWalletRechargePackage(id)
    if (!data) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    formData.value = {
      ...data,
      payPrice: fenToYuan(data.payPrice),
      bonusPrice: fenToYuan(data.bonusPrice),
    }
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
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = {
      ...formData.value,
      payPrice: yuanToFen(formData.value.payPrice),
      bonusPrice: yuanToFen(formData.value.bonusPrice),
    }
    if (formData.value.id) {
      await updateWalletRechargePackage(data)
      toast.success('修改成功')
    } else {
      await createWalletRechargePackage(data)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('pay:recharge-package:reload')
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
          <wd-form-item title="套餐名" title-width="220rpx" prop="name">
            <wd-input
              v-model="formData.name"
              clearable
              placeholder="请输入套餐名"
            />
          </wd-form-item>
          <wd-form-item title="支付金额(元)" title-width="220rpx" prop="payPrice" center>
            <wd-input-number v-model="formData.payPrice" :min="0" :step="0.01" :precision="2" />
          </wd-form-item>
          <wd-form-item title="赠送金额(元)" title-width="220rpx" prop="bonusPrice" center>
            <wd-input-number v-model="formData.bonusPrice" :min="0" :step="0.01" :precision="2" />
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
