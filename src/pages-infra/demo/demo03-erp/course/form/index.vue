<!-- 学生课程新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { Demo03Course } from '@/api/infra/demo/demo03/erp'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createDemo03Course, getDemo03Course, updateDemo03Course } from '@/api/infra/demo/demo03/erp'
import { delay, navigateBackPlus, showRecordNotFound } from '@/utils'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: string
  studentId?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}课程`)
const formData = ref<Demo03Course>({
  id: undefined,
  studentId: parseId(props.studentId),
  name: '',
  score: undefined,
})
const formLoading = ref(false)
const formSchema = createFormSchema({
  name: [{ required: true, message: '名字不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载课程详情 */
async function getDetail() {
  if (props.id == null) {
    if (!formData.value.studentId) {
      handleBack()
    }
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getDemo03Course(id)
    if (!data) {
      showRecordNotFound()
      return handleBack()
    }
    formData.value = data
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
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data: Demo03Course = {
      ...formData.value,
      score: formData.value.score != null ? Number(formData.value.score) : undefined,
    }
    if (formData.value.id) {
      await updateDemo03Course(data)
      toast.success('修改成功')
    } else {
      await createDemo03Course(data)
      toast.success('新增成功')
    }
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
          <wd-form-item title="名字" title-width="200rpx" prop="name">
            <wd-input v-model="formData.name" clearable placeholder="请输入课程名字" />
          </wd-form-item>
          <wd-form-item title="分数" title-width="200rpx" prop="score">
            <wd-input v-model="formData.score" type="number" clearable placeholder="请输入分数" />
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
