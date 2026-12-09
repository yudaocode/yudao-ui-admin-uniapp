<!-- 流程表达式新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { BpmProcessExpressionSaveReqVO } from '@/api/bpm/process-expression'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { createProcessExpression, getProcessExpression, updateProcessExpression } from '@/api/bpm/process-expression'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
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
const title = computed(() => `${props.id ? '编辑' : '新增'}流程表达式`)
const formData = ref<BpmProcessExpressionSaveReqVO>({
  id: undefined,
  name: '',
  status: CommonStatusEnum.ENABLE,
  expression: '',
}) // 表单数据
const formLoading = ref(false) // 表单提交中
const formSchema = createFormSchema({
  name: [{ required: true, message: '表达式名字不能为空' }],
  status: [{ required: true, message: '表达式状态不能为空' }],
  expression: [{ required: true, message: '表达式不能为空' }],
})
const formRef = ref<FormInstance>() // 表单组件引用

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-bpm/process-expression/index')
}

/** 加载流程表达式详情 */
async function getDetail() {
  if (!props.id) return
  formData.value = await getProcessExpression(props.id)
}

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求
    if (props.id) {
      await updateProcessExpression(formData.value)
      toast.success('修改成功')
    } else {
      await createProcessExpression(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('bpm:process-expression:reload')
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
          <wd-form-item title="表达式名字" title-width="180rpx" prop="name">
            <wd-input
              v-model="formData.name"
              clearable
              placeholder="请输入表达式名字"
            />
          </wd-form-item>
          <wd-form-item title="表达式状态" title-width="180rpx" prop="status" center>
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
          <wd-form-item title="表达式" title-width="180rpx" prop="expression">
            <wd-textarea
              v-model="formData.expression"
              clearable
              placeholder="请输入表达式"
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
