<!-- 线索新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { CrmClueRespVO, CrmClueSaveReqVO } from '@/api/crm/clue'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createClue, getClue, updateClue } from '@/api/crm/clue'
import { getAreaTree } from '@/api/system/area'
import UserFormPicker from '@/components/system-select/user-form-picker.vue'
import { useUserStore } from '@/store/user'
import { currRoute, delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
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
const userStore = useUserStore()
const title = computed(() => `${props.id ? '编辑' : '新增'}线索`)
const formLoading = ref(false)
const formData = ref<CrmClueSaveReqVO & Partial<Pick<CrmClueRespVO, 'transformStatus'>>>({
  id: undefined,
  name: '',
  source: undefined,
  mobile: '',
  ownerUserId: undefined,
  telephone: '',
  email: '',
  wechat: '',
  qq: '',
  industryId: undefined,
  level: undefined,
  areaId: undefined,
  detailAddress: '',
  contactNextTime: undefined,
  remark: '',
  transformStatus: false,
})
const formRef = ref<FormInstance>()
const pickerVisible = ref<Record<string, boolean>>({})
const areaTree = ref<any[]>([])
const formSchema = createFormSchema({
  name: [{ required: true, message: '线索名称不能为空' }],
  ownerUserId: [{ required: true, message: '负责人不能为空' }],
  mobile: [{ type: 'mobile', message: '请输入正确的手机' }],
  email: [{ type: 'email', message: '请输入正确的邮箱' }, { max: 255, message: '邮箱长度不能超过 255 个字符' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-crm/clue/index')
}

/** 应用页面预填参数 */
function applyQueryDefaults() {
  if (props.id) {
    return
  }
  const query = currRoute().query
  const numericProps = ['source', 'industryId', 'level', 'ownerUserId', 'areaId']
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === '') {
      return
    }
    ;(formData.value as Record<string, any>)[key] = ['industryId', 'ownerUserId'].includes(key) ? parseId(value) : numericProps.includes(key) ? Number(value) : value
  })
}

/** 加载线索详情 */
async function getDetail() {
  if (props.id == null) {
    // 新增时默认负责人为当前登录用户
    const userId = userStore.userInfo?.userId
    if (userId && userId !== -1 && !formData.value.ownerUserId) {
      formData.value.ownerUserId = userId
    }
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    formData.value = await getClue(id) as typeof formData.value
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
      await updateClue(formData.value)
      toast.success('修改成功')
    } else {
      await createClue(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('crm:clue:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  applyQueryDefaults()
  areaTree.value = await getAreaTree()
  await getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单区域 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="线索名称" title-width="200rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入线索名称" clearable />
          </wd-form-item>
          <yd-form-picker v-model="formData.source" label="客户来源" prop="source" :dict-type="DICT_TYPE.CRM_CUSTOMER_SOURCE" placeholder="请选择客户来源" />
          <wd-form-item title="手机" title-width="200rpx" prop="mobile">
            <wd-input v-model="formData.mobile" placeholder="请输入手机" clearable />
          </wd-form-item>
          <UserFormPicker v-model="formData.ownerUserId" label="负责人" prop="ownerUserId" placeholder="请选择负责人" :disabled="!!props.id" />
          <wd-form-item title="电话" title-width="200rpx" prop="telephone">
            <wd-input v-model="formData.telephone" placeholder="请输入电话" clearable />
          </wd-form-item>
          <wd-form-item title="邮箱" title-width="200rpx" prop="email">
            <wd-input v-model="formData.email" placeholder="请输入邮箱" clearable />
          </wd-form-item>
          <wd-form-item title="微信" title-width="200rpx" prop="wechat">
            <wd-input v-model="formData.wechat" placeholder="请输入微信" clearable />
          </wd-form-item>
          <wd-form-item title="QQ" title-width="200rpx" prop="qq">
            <wd-input v-model="formData.qq" placeholder="请输入 QQ" clearable />
          </wd-form-item>
          <yd-form-picker v-model="formData.industryId" label="客户行业" prop="industryId" :dict-type="DICT_TYPE.CRM_CUSTOMER_INDUSTRY" placeholder="请选择客户行业" />
          <yd-form-picker v-model="formData.level" label="客户级别" prop="level" :dict-type="DICT_TYPE.CRM_CUSTOMER_LEVEL" placeholder="请选择客户级别" />
          <yd-tree-select v-model="formData.areaId" :data="areaTree" label="地区" prop="areaId" label-width="200rpx" placeholder="请选择地区" />
          <wd-form-item title="详细地址" title-width="200rpx" prop="detailAddress">
            <wd-input v-model="formData.detailAddress" placeholder="请输入详细地址" clearable />
          </wd-form-item>
          <wd-form-item title="下次联系时间" title-width="200rpx" prop="contactNextTime" is-link placeholder="请选择下次联系时间" :value="formatDateTime(formData.contactNextTime)" @click="pickerVisible.contactNextTime = true" />
          <wd-datetime-picker v-model:visible="pickerVisible.contactNextTime" :model-value="formData.contactNextTime ?? ''" title="请选择下次联系时间" type="datetime" @update:model-value="formData.contactNextTime = $event === '' ? undefined : $event" />
          <wd-form-item title="备注" title-width="200rpx" prop="remark">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="200" show-word-limit clearable />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
    </view>

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
