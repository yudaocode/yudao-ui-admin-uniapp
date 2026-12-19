<!-- 学生新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { Demo03StudentErpSaveReqVO } from '@/api/infra/demo/demo03/erp'

import { computed, onMounted, reactive, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createDemo03Student, getDemo03Student, updateDemo03Student } from '@/api/infra/demo/demo03/erp'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate } from '@/utils/date'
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
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}学生`)
const formData = ref<Partial<Demo03StudentErpSaveReqVO>>({
  id: undefined,
  name: '',
  sex: undefined,
  birthday: undefined,
  description: '',
})
const formLoading = ref(false)
const pickerVisible = reactive({ birthday: false })
const formSchema = createFormSchema({
  name: [{ required: true, message: '名字不能为空' }],
  sex: [{ required: true, message: '性别不能为空' }],
  birthday: [{ required: true, message: '出生日期不能为空' }],
  description: [{ required: true, message: '简介不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/demo/demo03-erp/index')
}

/** 加载学生详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getDemo03Student(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    formLoading.value = false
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
    if (formData.value.id) {
      await updateDemo03Student(formData.value as Demo03StudentErpSaveReqVO)
      toast.success('修改成功')
    } else {
      await createDemo03Student(formData.value as Demo03StudentErpSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('infra:demo03-erp:reload')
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
            <wd-input v-model="formData.name" clearable placeholder="请输入名字" />
          </wd-form-item>
          <wd-form-item title="性别" title-width="200rpx" prop="sex" center>
            <wd-radio-group v-model="formData.sex" type="button">
              <wd-radio
                v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_USER_SEX)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </wd-radio>
            </wd-radio-group>
          </wd-form-item>
          <wd-form-item
            title="出生日期"
            title-width="200rpx"
            prop="birthday"
            is-link
            :value="formatDate(formData.birthday)"
            placeholder="请选择出生日期"
            @click="pickerVisible.birthday = true"
          />
          <wd-datetime-picker
            v-model:visible="pickerVisible.birthday"
            :model-value="formData.birthday ?? ''"
            title="请选择出生日期"
            type="date"
            @update:model-value="formData.birthday = $event === '' ? undefined : $event"
          />
          <wd-form-item title="简介" title-width="200rpx" prop="description">
            <wd-textarea v-model="formData.description" clearable placeholder="请输入简介" />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
      <view class="px-24rpx pt-16rpx text-24rpx text-[#999]">
        提示：学生课程、班级在详情页中独立维护。
      </view>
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
