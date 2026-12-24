<!-- 租户新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { TenantSaveReqVO } from '@/api/system/tenant'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createTenant, getTenant, updateTenant } from '@/api/system/tenant'
import { getIntDictOptions } from '@/hooks/useDict'
import TenantPackageFormPicker from '@/pages-system/tenant/package/components/tenant-package-form-picker.vue'
import { arrayToLines, delay, linesToArray, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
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
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}租户`)
const formData = ref<TenantSaveReqVO>({
  id: undefined,
  name: '',
  packageId: undefined,
  contactName: '',
  contactMobile: '',
  accountCount: undefined,
  expireTime: undefined,
  websites: [],
  status: CommonStatusEnum.ENABLE,
  username: '',
  password: '',
})
const formLoading = ref(false)
const formSchema = createFormSchema({
  name: [{ required: true, message: '租户名称不能为空' }],
  packageId: [{ required: true, message: '租户套餐不能为空' }],
  contactName: [{ required: true, message: '联系人不能为空' }],
  contactMobile: [{ type: 'mobile', message: '联系手机格式不正确' }],
  accountCount: [{ required: true, message: '账号额度不能为空' }],
  expireTime: [{ required: true, message: '过期时间不能为空' }],
  username: [
    { required: () => !formData.value.id, message: '用户名称不能为空' },
    { min: 4, max: 30, message: '用户名称长度为 4-30 个字符' },
    { pattern: /^[a-z\d]+$/i, message: '用户名称只能包含数字、字母' },
  ],
  password: [{ required: () => !formData.value.id, message: '用户密码不能为空' }, { min: 4, max: 16, message: '密码长度为 4-16 位' }],
})
const formRef = ref<FormInstance>()
const pickerVisible = ref<Record<string, boolean>>({})
const websitesText = ref('') // 绑定域名文本（换行分隔）

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/tenant/index')
}

/** 加载租户详情 */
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
    formData.value = await getTenant(id)
    websitesText.value = arrayToLines(formData.value.websites)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function handleSubmit() {
  // 绑定域名按换行拆成数组
  formData.value.websites = linesToArray(websitesText.value)
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateTenant(formData.value)
      toast.success('修改成功')
    } else {
      await createTenant(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('system:tenant:reload')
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
          <wd-form-item title="租户名称" title-width="200rpx" prop="name">
            <wd-input
              v-model="formData.name"
              clearable
              placeholder="请输入租户名称"
            />
          </wd-form-item>
          <TenantPackageFormPicker v-model="formData.packageId" prop="packageId" />
          <wd-form-item title="联系人" title-width="200rpx" prop="contactName">
            <wd-input
              v-model="formData.contactName"
              clearable
              placeholder="请输入联系人"
            />
          </wd-form-item>
          <wd-form-item title="联系手机" title-width="200rpx" prop="contactMobile">
            <wd-input
              v-model="formData.contactMobile"
              clearable
              placeholder="请输入联系手机"
            />
          </wd-form-item>
          <!-- 新增时显示用户名和密码 -->
          <wd-form-item v-if="!formData.id" title="用户名称" title-width="200rpx" prop="username">
            <wd-input
              v-model="formData.username"
              clearable
              placeholder="请输入用户名称"
            />
          </wd-form-item>
          <wd-form-item v-if="!formData.id" title="用户密码" title-width="200rpx" prop="password">
            <wd-input
              v-model="formData.password"
              show-password
              clearable
              placeholder="请输入用户密码"
            />
          </wd-form-item>
          <wd-form-item title="账号额度" title-width="200rpx" prop="accountCount" center>
            <wd-input-number
              v-model="formData.accountCount"
              :min="0"
              :precision="0"
              allow-null
            />
          </wd-form-item>
          <wd-form-item
            title="过期时间"
            title-width="200rpx"
            prop="expireTime"
            is-link
            :value="formatDate(formData.expireTime)"
            placeholder="请选择过期时间"
            @click="pickerVisible.expireTime = true"
          />
          <wd-datetime-picker
            v-model:visible="pickerVisible.expireTime"
            :model-value="formData.expireTime ?? ''"
            title="请选择过期时间"
            type="date"
            @update:model-value="formData.expireTime = $event === '' ? undefined : $event"
          />
          <wd-form-item title="绑定域名" title-width="200rpx" prop="websites">
            <wd-textarea
              v-model="websitesText"
              clearable
              placeholder="请输入绑定域名，多个换行分隔"
              :rows="2"
            />
          </wd-form-item>
          <wd-form-item title="租户状态" title-width="200rpx" prop="status" center>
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
