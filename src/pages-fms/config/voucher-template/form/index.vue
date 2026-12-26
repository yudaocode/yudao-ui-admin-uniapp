<!-- 凭证模板编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { FmsAuxiliaryTypeRespVO } from '@/api/fms/config/auxiliary/type'
import type { FmsSubjectRespVO } from '@/api/fms/config/subject'
import type {
  FmsVoucherTemplateEntryVO,
  FmsVoucherTemplateSaveReqVO,
} from '@/api/fms/config/voucher-template'
import type { FmsVoucherTemplateCategoryRespVO } from '@/api/fms/config/voucher-template-category'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleAuxiliaryTypeList } from '@/api/fms/config/auxiliary/type'
import { getSimpleSubjectList } from '@/api/fms/config/subject'
import { getVoucherTemplateList, updateVoucherTemplate } from '@/api/fms/config/voucher-template'
import { getSimpleVoucherTemplateCategoryList } from '@/api/fms/config/voucher-template-category'
import { useAccess } from '@/hooks/useAccess'
import { useFmsStore } from '@/store/fms'
import { delay, navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

import CategoryFormPicker from './modules/category-form-picker.vue'
import TemplateEntryForm from './modules/template-entry-form.vue'

/** 凭证模板表单分录：编辑时辅助核算项目数组始终存在 */
type FmsVoucherTemplateFormEntry = Omit<FmsVoucherTemplateEntryVO, 'auxiliaries'> & {
  auxiliaries: NonNullable<FmsVoucherTemplateEntryVO['auxiliaries']> // 辅助核算项目数组
}

/** 凭证模板表单数据：分类编号选择前允许为空 */
type FmsVoucherTemplateFormData = Omit<FmsVoucherTemplateSaveReqVO, 'categoryId' | 'entries'> & {
  categoryId?: number // 分类编号
  entries: FmsVoucherTemplateFormEntry[] // 凭证模板分录数组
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
const { hasAccessByCodes } = useAccess()
const fmsStore = useFmsStore()
const canEdit = computed(() => fmsStore.isAccountSetWritable && hasAccessByCodes(['fms:config:voucher-template:update'])) // 仅账套可写且有权限时可编辑
const formLoading = ref(false)
const formData = ref<FmsVoucherTemplateFormData>({
  id: undefined,
  accountSetId: 0,
  categoryId: undefined,
  name: '',
  entries: [],
})
const formSchema = createFormSchema({
  categoryId: [{ required: true, message: '请选择模板分类' }],
  name: [{ required: true, message: '模板名称不能为空' }],
})
const formRef = ref<FormInstance>()
const entryFormRef = ref<InstanceType<typeof TemplateEntryForm>>()
const categories = ref<FmsVoucherTemplateCategoryRespVO[]>([])
const subjects = ref<FmsSubjectRespVO[]>([]) // 平铺科目列表，用于分录科目选择与校验
const auxiliaryTypes = ref<FmsAuxiliaryTypeRespVO[]>([]) // 辅助核算类别列表

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-fms/config/voucher-template/index')
}

/** 加载凭证模板详情（凭证模板无 /get 接口，从账套级列表中查找） */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  const accountSetId = fmsStore.accountSet?.id
  if (!accountSetId) {
    return
  }
  try {
    const list = await getVoucherTemplateList(accountSetId)
    const template = list.find(item => item.id === id)
    if (!template) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    formData.value = {
      id: template.id,
      accountSetId: template.accountSetId,
      categoryId: template.categoryId,
      name: template.name,
      entries: template.entries.map(entry => ({ ...entry, auxiliaries: entry.auxiliaries || [] })),
    }
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 提交表单 */
async function handleSubmit() {
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  if (!entryFormRef.value?.validate()) {
    return
  }
  const accountSetId = fmsStore.accountSet?.id
  if (!accountSetId || !formData.value.id || !formData.value.categoryId) {
    return
  }

  formLoading.value = true
  try {
    const data: FmsVoucherTemplateSaveReqVO = {
      id: formData.value.id,
      accountSetId,
      name: formData.value.name,
      categoryId: formData.value.categoryId,
      entries: formData.value.entries.map(entry => ({
        digest: entry.digest.trim(),
        subjectId: entry.subjectId!,
        quantity: entry.quantity,
        unitPrice: entry.unitPrice,
        debitAmount: entry.debitAmount,
        creditAmount: entry.creditAmount,
        auxiliaries: entry.auxiliaries
          .filter(item => item.itemId)
          .map(item => ({ type: item.type, typeId: item.typeId, itemId: item.itemId!, name: item.name })),
      })),
    }
    await updateVoucherTemplate(data)
    toast.success('修改成功')
    uni.$emit('fms:config:voucher-template:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await fmsStore.loadAccountSetList()
  // 只读账套或无修改权限时，直达链接也不进入编辑
  if (!canEdit.value) {
    return handleBack()
  }
  const accountSetId = fmsStore.accountSet?.id
  formData.value.accountSetId = accountSetId || 0
  if (accountSetId) {
    ;[categories.value, subjects.value, auxiliaryTypes.value] = await Promise.all([
      getSimpleVoucherTemplateCategoryList(accountSetId),
      getSimpleSubjectList(accountSetId),
      getSimpleAuxiliaryTypeList(accountSetId),
    ])
  }
  await getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="编辑凭证模板"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单区域 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <CategoryFormPicker
            v-model="formData.categoryId"
            prop="categoryId"
            :categories="categories"
          />
          <wd-form-item title="模板名称" title-width="180rpx" prop="name">
            <wd-input
              v-model="formData.name"
              clearable
              placeholder="请输入模板名称"
              :maxlength="255"
            />
          </wd-form-item>
        </wd-cell-group>

        <!-- 模板分录 -->
        <view class="p-24rpx">
          <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
            模板分录
          </view>
          <TemplateEntryForm
            ref="entryFormRef"
            v-model="formData.entries"
            :account-set-id="fmsStore.accountSet?.id"
            :subjects="subjects"
            :auxiliary-types="auxiliaryTypes"
          />
        </view>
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
