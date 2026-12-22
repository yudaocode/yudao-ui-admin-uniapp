<!-- 用户新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { UserSaveReqVO } from '@/api/system/user'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createUser, getUser, updateUser } from '@/api/system/user'
import DeptFormPicker from '@/components/system-select/dept-form-picker.vue'
import { getIntDictOptions } from '@/hooks/useDict'
import PostFormPicker from '@/pages-system/post/components/post-form-picker.vue'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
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
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}用户`)
const formData = ref<UserSaveReqVO>({
  id: undefined,
  username: '',
  nickname: '',
  password: '',
  mobile: '',
  email: '',
  sex: undefined,
  deptId: undefined,
  postIds: [],
  remark: '',
})
const formLoading = ref(false)
const formSchema = createFormSchema({
  username: [
    { required: true, message: '用户名称不能为空' },
    { min: 4, max: 30, message: '用户名称长度为 4-30 个字符' },
    { pattern: /^[a-z\d]+$/i, message: '用户名称只能包含数字、字母' },
  ],
  nickname: [{ required: true, message: '用户昵称不能为空' }, { max: 30, message: '用户昵称长度不能超过 30 个字符' }],
  password: [{ required: () => !formData.value.id, message: '用户密码不能为空' }, { min: 4, max: 16, message: '密码长度为 4-16 位' }],
  email: [{ type: 'email', message: '请输入正确的邮箱地址' }, { max: 50, message: '邮箱长度不能超过 50 个字符' }],
  mobile: [{ type: 'mobile', message: '请输入正确的手机号码' }],
  sex: [{ required: true, message: '性别不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/user/index')
}

/** 加载用户详情 */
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
    const data = await getUser(id)
    if (!data) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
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
    if (formData.value.id) {
      await updateUser(formData.value)
      toast.success('修改成功')
    } else {
      await createUser(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('system:user:reload')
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
          <wd-form-item title="用户名称" title-width="180rpx" prop="username">
            <wd-input
              v-model="formData.username"
              :disabled="!!formData.id"
              clearable
              placeholder="请输入用户名称"
            />
          </wd-form-item>
          <wd-form-item v-if="!formData.id" title="用户密码" title-width="180rpx" prop="password">
            <wd-input
              v-model="formData.password"
              show-password
              clearable
              placeholder="请输入用户密码"
            />
          </wd-form-item>
          <wd-form-item title="用户昵称" title-width="180rpx" prop="nickname">
            <wd-input
              v-model="formData.nickname"
              clearable
              placeholder="请输入用户昵称"
            />
          </wd-form-item>
          <DeptFormPicker
            v-model="formData.deptId"
            label="归属部门"
          />
          <PostFormPicker v-model="formData.postIds" />
          <wd-form-item title="邮箱" title-width="180rpx" prop="email">
            <wd-input
              v-model="formData.email"
              clearable
              placeholder="请输入邮箱"
            />
          </wd-form-item>
          <wd-form-item title="手机号码" title-width="180rpx" prop="mobile">
            <wd-input
              v-model="formData.mobile"
              clearable
              placeholder="请输入手机号码"
            />
          </wd-form-item>
          <wd-form-item title="性别" title-width="180rpx" center prop="sex">
            <wd-radio-group v-model="formData.sex" type="button">
              <wd-radio v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_USER_SEX)" :key="dict.value" :value="dict.value">
                {{ dict.label }}
              </wd-radio>
            </wd-radio-group>
          </wd-form-item>
          <wd-form-item title="备注" title-width="180rpx">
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
