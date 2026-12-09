<!-- 定时任务新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { JobSaveReqVO } from '@/api/infra/job'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { createJob, getJob, updateJob } from '@/api/infra/job'
import { delay, navigateBackPlus } from '@/utils'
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
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}定时任务`)
const formData = ref<JobSaveReqVO>({
  id: undefined,
  name: '',
  handlerName: '',
  handlerParam: '',
  cronExpression: '',
  retryCount: 0,
  retryInterval: 0,
  monitorTimeout: 0,
}) // 表单数据
const formLoading = ref(false) // 表单加载或提交中
const formSchema = createFormSchema({
  name: [{ required: true, message: '任务名称不能为空' }],
  handlerName: [{ required: true, message: '处理器名称不能为空' }],
  cronExpression: [{ required: true, message: 'CRON 表达式不能为空' }],
  retryCount: [{ required: true, message: '重试次数不能为空' }],
  retryInterval: [{ required: true, message: '重试间隔不能为空' }],
})
const formRef = ref<FormInstance>() // 表单组件引用

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/job/index')
}

/** 加载定时任务详情 */
async function getDetail() {
  if (props.id === undefined) return
  const id = parseId(props.id)
  if (!id) return handleBack()
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getJob(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateJob(formData.value)
      toast.success('修改成功')
    } else {
      await createJob(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('infra:job:reload')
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
          <wd-form-item title="任务名称" title-width="200rpx" prop="name">
            <wd-input
              v-model="formData.name"
              clearable
              placeholder="请输入任务名称"
            />
          </wd-form-item>
          <wd-form-item title="处理器名称" title-width="200rpx" prop="handlerName">
            <wd-input
              v-model="formData.handlerName"
              :readonly="!!formData.id"
              clearable
              placeholder="请输入处理器名称"
            />
          </wd-form-item>
          <wd-form-item title="处理器参数" title-width="200rpx" prop="handlerParam">
            <wd-input
              v-model="formData.handlerParam"
              clearable
              placeholder="请输入处理器参数"
            />
          </wd-form-item>
          <wd-form-item title="CRON 表达式" title-width="200rpx" prop="cronExpression">
            <wd-input
              v-model="formData.cronExpression"
              clearable
              placeholder="请输入 CRON 表达式"
            />
          </wd-form-item>
          <wd-form-item title="重试次数" title-width="200rpx" prop="retryCount">
            <wd-input
              v-model.number="formData.retryCount"
              type="number"
              clearable
              placeholder="请输入重试次数"
            />
          </wd-form-item>
          <wd-form-item title="重试间隔(ms)" title-width="200rpx" prop="retryInterval">
            <wd-input
              v-model.number="formData.retryInterval"
              type="number"
              clearable
              placeholder="请输入重试间隔"
            />
          </wd-form-item>
          <wd-form-item title="监控超时(ms)" title-width="200rpx" prop="monitorTimeout">
            <wd-input
              v-model.number="formData.monitorTimeout"
              type="number"
              clearable
              placeholder="请输入监控超时时间"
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
