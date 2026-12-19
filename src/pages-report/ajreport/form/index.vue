<!-- 数据报表、大屏新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AjReportSaveReqVO } from '@/api/report/ajreport/report'
import type { RoleRespVO } from '@/api/system/role'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createDashboard, getDashboard, updateDashboard } from '@/api/report/ajreport/dashboard'
import { createDocument, getDocument, updateDocument } from '@/api/report/ajreport/document'
import { getSimpleRoleList } from '@/api/system/role'
import UserFormPicker from '@/components/system-select/user-form-picker.vue'
import { useAccess } from '@/hooks/useAccess'
import { getIntDictOptions, getStringDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { AJ_DOCUMENT_TYPES, AJ_REPORT_TYPE, AJ_VIEW_SCOPE, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { createFormSchema } from '@/utils/wot'
import { AJ_DOMAIN_CONFIG, parseDomain } from '@/pages-report/ajreport/utils'
import { parseId } from '@/utils/id'

const props = defineProps<{
  domain?: string // 管理域：document 数据报表、dashboard 大屏
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const API = {
  document: { get: getDocument, create: createDocument, update: updateDocument },
  dashboard: { get: getDashboard, create: createDashboard, update: updateDashboard },
}

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const domain = computed(() => {
  const value = parseDomain(props.domain)
  return value === 'print' ? undefined : value
}) // 本页只处理数据报表、大屏；打印模板的字段不同，见 print/form
const config = computed(() => domain.value ? AJ_DOMAIN_CONFIG[domain.value] : undefined)
const permission = computed(() => props.id ? config.value?.permissions.update : config.value?.permissions.create)
const title = computed(() => `${props.id ? '编辑' : '新增'}${config.value?.name || ''}`)
const typeColumns = computed(() => getStringDictOptions(DICT_TYPE.REPORT_AJ_REPORT_TYPE)
  .filter(dict => AJ_DOCUMENT_TYPES.includes(dict.value))
  .map(dict => ({ label: dict.label, value: dict.value }))) // 类型下拉：只列 Excel、Word、PDF
const roleOptions = ref<RoleRespVO[]>([])
const formLoading = ref(false)
const detailLoading = ref(false) // 详情加载中：加载完成前不提交，避免缺版本号
const formData = ref<AjReportSaveReqVO>({
  code: '',
  name: '',
  groupName: '',
  type: props.domain === 'dashboard' ? AJ_REPORT_TYPE.DASHBOARD : AJ_REPORT_TYPE.EXCEL,
  picUrl: '',
  description: '',
  author: '',
  status: CommonStatusEnum.ENABLE,
  viewScope: AJ_VIEW_SCOPE.ALL, // 新建默认全部可见
  viewUserIds: [],
  viewRoleIds: [],
})
const formSchema = createFormSchema({
  name: [{ required: true, message: '名称不能为空' }, { max: 100, message: '不超过 100 个字符' }],
  code: [
    { required: true, message: '编码不能为空' },
    { max: 50, message: '不超过 50 个字符' },
    { pattern: /^\w+$/, message: '英文字母、数字或下划线' },
  ],
  type: [{ required: true, message: '请选择报表类型' }],
  author: [{ max: 512, message: '不超过 512 个字符' }],
  description: [{ max: 255, message: '不超过 255 个字符' }],
  status: [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus(domain.value === 'dashboard' ? '/pages-report/ajreport/dashboard/index' : '/pages-report/ajreport/document/index')
}

/** 加载详情：带回版本号、可见范围 */
async function getDetail() {
  if (props.id == null || !domain.value) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  detailLoading.value = true
  try {
    const detail = await API[domain.value].get(id)
    if (!detail) {
      toast.show(`${config.value!.name}不存在`)
      delay(handleBack)
      return
    }
    formData.value = { ...detail, viewUserIds: detail.viewUserIds || [], viewRoleIds: detail.viewRoleIds || [] }
  } finally {
    detailLoading.value = false
  }
}

/** 加载角色选项 */
async function loadRoles() {
  try {
    roleOptions.value = await getSimpleRoleList()
  } catch {
    roleOptions.value = []
  }
}

/** 提交表单：修改时带详情的 version，版本冲突由后端拒绝 */
async function handleSubmit() {
  const { valid } = await formRef.value.validate()
  if (!valid || !domain.value) {
    return
  }
  formLoading.value = true
  try {
    const specified = formData.value.viewScope === AJ_VIEW_SCOPE.SPECIFIED
    const data: AjReportSaveReqVO = { // 可见范围选「全部」时不带用户、角色
      ...formData.value,
      viewUserIds: specified ? formData.value.viewUserIds : [],
      viewRoleIds: specified ? formData.value.viewRoleIds : [],
    }
    if (props.id) {
      await API[domain.value].update(data)
      toast.success('修改成功')
    } else {
      await API[domain.value].create(data)
      toast.success('新增成功')
    }
    uni.$emit(config.value!.reloadEvent)
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  if (domain.value && permission.value && hasAccessByCodes([permission.value])) {
    loadRoles()
    getDetail()
  }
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

    <!-- 参数错误、无权限 -->
    <view v-if="!domain || !hasAccessByCodes([permission || ''])" class="flex flex-col items-center px-48rpx pt-200rpx text-center">
      <wd-icon name="lock" size="96rpx" color="#faad14" />
      <view class="mt-24rpx text-30rpx text-[#333]">
        {{ domain ? `暂无${config!.name}${props.id ? '修改' : '新增'}权限` : '页面参数不正确' }}
      </view>
    </view>

    <!-- 表单区域：基本信息和可见范围，设计内容在管理后台的设计器里 -->
    <template v-else>
      <view>
        <wd-form ref="formRef" :model="formData" :schema="formSchema">
          <wd-cell-group border>
            <wd-form-item :title="`${config!.name}名称`" title-width="180rpx" prop="name">
              <wd-input v-model="formData.name" clearable :placeholder="`请输入${config!.name}名称`" />
            </wd-form-item>
            <wd-form-item :title="`${config!.name}编码`" title-width="180rpx" prop="code">
              <wd-input v-model="formData.code" :disabled="!!props.id" clearable placeholder="英文字母、数字或下划线，创建后不可改" />
            </wd-form-item>
            <yd-form-picker
              v-if="domain === 'document'"
              v-model="formData.type"
              label="报表类型"
              label-width="180rpx"
              prop="type"
              :columns="typeColumns"
              :disabled="!!props.id"
              placeholder="请选择报表类型"
            />
            <wd-form-item title="制作人" title-width="180rpx" prop="author">
              <wd-input v-model="formData.author" clearable placeholder="请输入制作人" />
            </wd-form-item>
            <wd-form-item title="描述" title-width="180rpx" prop="description">
              <wd-textarea v-model="formData.description" placeholder="请输入描述" :maxlength="255" show-word-limit clearable />
            </wd-form-item>
            <wd-form-item title="状态" title-width="180rpx" center prop="status">
              <wd-radio-group v-model="formData.status" type="button">
                <wd-radio v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)" :key="dict.value" :value="dict.value">
                  {{ dict.label }}
                </wd-radio>
              </wd-radio-group>
            </wd-form-item>
            <wd-form-item title="缩略图" title-width="180rpx" prop="picUrl">
              <yd-upload-img v-model="formData.picUrl" />
            </wd-form-item>
            <!-- 可见范围：有修改权限、能打开这张报表的人都可以改；创建人始终可见 -->
            <wd-form-item title="可见范围" title-width="180rpx" center prop="viewScope">
              <wd-radio-group v-model="formData.viewScope" type="button">
                <wd-radio :value="AJ_VIEW_SCOPE.ALL">
                  全部
                </wd-radio>
                <wd-radio :value="AJ_VIEW_SCOPE.SPECIFIED">
                  指定
                </wd-radio>
              </wd-radio-group>
            </wd-form-item>
            <template v-if="formData.viewScope === AJ_VIEW_SCOPE.SPECIFIED">
              <UserFormPicker
                v-model="formData.viewUserIds"
                type="checkbox"
                label="可见用户"
                placeholder="请选择可见用户"
              />
              <yd-form-picker
                v-model="formData.viewRoleIds"
                type="checkbox"
                label="可见角色"
                label-width="180rpx"
                :columns="roleOptions"
                label-key="name"
                value-key="id"
                filterable
                placeholder="请选择可见角色"
              />
            </template>
          </wd-cell-group>
        </wd-form>
        <view class="px-32rpx py-16rpx text-24rpx text-[#999]">
          可见范围选「指定」时创建人始终可见；报表设计请在电脑端管理后台的设计器中完成。
        </view>
        <view class="h-180rpx" />
      </view>

      <!-- 底部保存按钮 -->
      <view class="yd-detail-footer">
        <wd-button type="primary" block :loading="formLoading" :disabled="detailLoading" @click="handleSubmit">
          保存
        </wd-button>
      </view>
    </template>
  </view>
</template>
