<!-- 数据源配置新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { DataSourceConfigSaveReqVO } from '@/api/infra/data-source-config'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { createDataSourceConfig, getDataSourceConfig, updateDataSourceConfig } from '@/api/infra/data-source-config'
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
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}数据源配置`)
const formData = ref<Partial<DataSourceConfigSaveReqVO>>({
  id: undefined,
  name: '',
  url: '',
  username: '',
  password: '',
}) // 表单数据
const formLoading = ref(false) // 表单加载或提交中
const formSchema = createFormSchema({
  name: [{ required: true, message: '数据源名称不能为空' }],
  url: [{ required: true, message: '数据源连接不能为空' }],
  username: [{ required: true, message: '用户名不能为空' }],
  password: [{ required: true, message: '密码不能为空' }],
})
const formRef = ref<FormInstance>() // 表单组件引用

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/data-source-config/index')
}

/** 加载数据源配置详情 */
async function getDetail() {
  if (props.id === undefined) return
  // 主数据源（编号 0）不可编辑，按无效编号返回
  const id = parseId(props.id)
  if (!id) return handleBack()
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getDataSourceConfig(id)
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
    const data = formData.value as DataSourceConfigSaveReqVO
    if (data.id) {
      await updateDataSourceConfig(data)
      toast.success('修改成功')
    } else {
      await createDataSourceConfig(data)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('infra:data-source-config:reload')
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
          <wd-form-item title="数据源名称" title-width="200rpx" prop="name">
            <wd-input
              v-model="formData.name"
              clearable
              placeholder="请输入数据源名称"
            />
          </wd-form-item>
          <wd-form-item title="数据源连接" title-width="200rpx" prop="url">
            <wd-input
              v-model="formData.url"
              clearable
              placeholder="请输入数据源连接"
            />
          </wd-form-item>
          <wd-form-item title="用户名" title-width="200rpx" prop="username">
            <wd-input
              v-model="formData.username"
              clearable
              placeholder="请输入用户名"
            />
          </wd-form-item>
          <wd-form-item title="密码" title-width="200rpx" prop="password">
            <wd-input
              v-model="formData.password"
              show-password
              clearable
              :placeholder="formData.id ? '编辑需重新输入密码' : '请输入密码'"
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
