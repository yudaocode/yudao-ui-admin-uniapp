<!-- 凭证新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { FmsAuxiliaryTypeRespVO } from '@/api/fms/config/auxiliary/type'
import type { FmsSubjectRespVO } from '@/api/fms/config/subject'
import type { FmsVoucherTemplateRespVO } from '@/api/fms/config/voucher-template'
import type { FmsVoucherTemplateCategoryRespVO } from '@/api/fms/config/voucher-template-category'
import type { FmsVoucherWordRespVO } from '@/api/fms/config/voucher-word'
import type { FmsVoucherRespVO, FmsVoucherSaveReqVO } from '@/api/fms/voucher'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import dayjs from 'dayjs'

import { getSimpleAuxiliaryTypeList } from '@/api/fms/config/auxiliary/type'
import { getSimpleSubjectList } from '@/api/fms/config/subject'
import { createVoucherTemplate, getSimpleVoucherTemplateList } from '@/api/fms/config/voucher-template'
import { getSimpleVoucherTemplateCategoryList } from '@/api/fms/config/voucher-template-category'
import { getSimpleVoucherWordList } from '@/api/fms/config/voucher-word'
import {
  createVoucher,
  getNextVoucherNumber,
  getVoucher,
  updateVoucher,
} from '@/api/fms/voucher'
import AccountSetSwitch from '@/components/fms-account-set/account-set-switch.vue'
import { useAccess } from '@/hooks/useAccess'
import VoucherWordFormPicker from '@/pages-fms/config/voucher-word/components/voucher-word-form-picker.vue'
import { formatFmsAmount, formatFmsUppercaseMoney } from '@/pages-fms/utils'
import { FMS_SUBJECT_STATUS, FMS_VOUCHER_STATUS } from '@/utils/constants'
import { useFmsStore } from '@/store/fms'
import { delay, navigateBackPlus } from '@/utils'
import { formatDate, formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

import VoucherEntryForm from './modules/entry-form.vue'

/** 凭证分录编辑状态 */
interface VoucherEntryFormState {
  id?: number // 分录编号
  digest: string // 摘要内容
  subjectId?: number // 科目编号
  quantity?: number // 数量（无录入 UI，编辑时原样透传，避免覆盖已有数量核算数据）
  unitPrice?: number // 单价（同数量，仅透传）
  debitAmount?: number // 借方金额
  creditAmount?: number // 贷方金额
  auxiliaries: { typeId: number, itemId?: number, name?: string }[] // 辅助核算项目
}

/** 凭证表单数据：凭证字、凭证号、凭证日期选择前允许为空 */
interface FmsVoucherFormData extends Omit<FmsVoucherSaveReqVO, 'accountSetId' | 'voucherWordId' | 'voucherNumber' | 'voucherTime' | 'entries'> {
  voucherWordId?: number // 凭证字编号
  voucherNumber?: number // 凭证号
  voucherTime?: Date | number // 凭证日期
  entries: VoucherEntryFormState[] // 凭证分录
}

const props = defineProps<{ id?: number }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const fmsStore = useFmsStore()
const title = computed(() => props.id ? '编辑凭证' : '录凭证')
const formLoading = ref(false)
const formData = ref<FmsVoucherFormData>({
  id: undefined,
  voucherWordId: undefined,
  voucherNumber: undefined,
  voucherTime: undefined,
  attachmentCount: 0,
  entries: [],
})
const formRef = ref<FormInstance>()
const entryEditorRef = ref<InstanceType<typeof VoucherEntryForm>>()
const dateVisible = ref(false) // 凭证日期选择器状态
const voucherWordList = ref<FmsVoucherWordRespVO[]>([])
const subjectList = ref<FmsSubjectRespVO[]>([]) // 平铺科目列表
const auxiliaryTypeList = ref<FmsAuxiliaryTypeRespVO[]>([]) // 辅助核算类别列表
const detail = ref<FmsVoucherRespVO>()
const templateSelectVisible = ref(false) // 套用模板弹窗状态
const templateList = ref<FmsVoucherTemplateRespVO[]>([])
const templateSaveVisible = ref(false)
const templateSaveLoading = ref(false)
const templateCategories = ref<FmsVoucherTemplateCategoryRespVO[]>([])
const templateForm = ref({ name: '', categoryId: undefined as number | undefined, saveMoney: false }) // saveMoney：是否保存数量、单价和借贷金额
const formSchema = createFormSchema({
  voucherWordId: [{ required: true, message: '凭证字不能为空' }],
  voucherNumber: [
    { required: true, message: '凭证号不能为空' },
    { validator: value => Number.isInteger(Number(value)) && Number(value) > 0, message: '凭证号必须为正整数' },
  ],
  voucherTime: [{ required: true, message: '凭证日期不能为空' }],
  attachmentCount: [{ required: true, message: '附单据张数不能为空' }],
})

const accountSetId = computed(() => fmsStore.accountSet?.id)
const savePermission = computed(() => props.id ? 'fms:voucher:update' : 'fms:voucher:create')
const readOnly = computed(() =>
  detail.value?.status === FMS_VOUCHER_STATUS.APPROVED
  || Boolean(detail.value?.closingGenerated)
  || !fmsStore.isAccountSetWritable
  || !hasAccessByCodes([savePermission.value]),
) // 已审核、结账生成、只读成员或无保存权限时不允许编辑
const minVoucherDate = computed(() =>
  fmsStore.currentMonth ? dayjs(`${fmsStore.currentMonth}-01`).valueOf() : undefined,
) // 凭证日期不能早于当前会计期间
const filledEntries = computed(() =>
  formData.value.entries.filter(entry => !isEntryEmpty(entry)),
) // 非空白的有效分录
const debitTotal = computed(() => sumAmount('debitAmount'))
const creditTotal = computed(() => sumAmount('creditAmount'))
const balanced = computed(() => debitTotal.value === creditTotal.value) // 借贷是否平衡，允许合计为负的红字凭证

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-fms/voucher/list/index')
}

/** 判断分录是否完全空白 */
function isEntryEmpty(entry: VoucherEntryFormState) {
  return !(
    entry.digest?.trim()
    || entry.subjectId
    || entry.debitAmount
    || entry.creditAmount
    || entry.auxiliaries.some(item => item.itemId)
  )
}

/** 汇总借方或贷方金额 */
function sumAmount(field: 'debitAmount' | 'creditAmount') {
  return Number(
    formData.value.entries.reduce((total, entry) => total + Number(entry[field] || 0), 0).toFixed(2),
  )
}

/** 创建空白分录 */
function createEmptyEntry(): VoucherEntryFormState {
  return {
    digest: '',
    auxiliaries: [],
  }
}

/** 获得默认凭证日期：当前期间内取今天，否则取当前期间最后一天 */
function getDefaultVoucherTime() {
  const currentMonth = fmsStore.currentMonth
  if (!currentMonth || dayjs().format('YYYY-MM') === currentMonth) {
    return dayjs().startOf('day').valueOf()
  }
  return dayjs(`${currentMonth}-01`).endOf('month').startOf('day').valueOf()
}

/** 刷新凭证号 */
async function refreshVoucherNumber() {
  const currentAccountSetId = accountSetId.value
  const { voucherWordId, voucherTime } = formData.value
  if (props.id || !currentAccountSetId || !voucherWordId || !voucherTime) {
    return
  }
  formData.value.voucherNumber = await getNextVoucherNumber(
    currentAccountSetId,
    voucherWordId,
    formatDateTime(voucherTime),
  )
}

/** 初始化新增表单 */
async function initCreate() {
  formData.value.voucherWordId
    = voucherWordList.value.find(item => item.defaultStatus)?.id || voucherWordList.value[0]?.id
  formData.value.voucherTime = getDefaultVoucherTime()
  formData.value.entries = [createEmptyEntry(), createEmptyEntry()]
  await refreshVoucherNumber()
}

/** 加载凭证详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  const currentAccountSetId = accountSetId.value
  if (!currentAccountSetId) {
    return
  }
  try {
    toast.loading('加载中...')
    const data = await getVoucher(currentAccountSetId, id)
    detail.value = data
    formData.value = {
      id: data.id,
      voucherWordId: data.voucherWordId,
      voucherNumber: data.voucherNumber,
      voucherTime: dayjs(data.voucherTime).startOf('day').valueOf(),
      attachmentCount: data.attachmentCount,
      entries: (data.entries || []).map(entry => ({
        id: entry.id,
        digest: entry.digest,
        subjectId: entry.subjectId,
        quantity: entry.quantity ?? undefined,
        unitPrice: entry.unitPrice ?? undefined,
        debitAmount: entry.debitAmount ?? undefined,
        creditAmount: entry.creditAmount ?? undefined,
        auxiliaries: (entry.auxiliaries || []).map(item => ({
          typeId: item.typeId,
          itemId: item.itemId,
          name: item.name,
        })),
      })),
    }
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 提交表单 */
async function handleSubmit() {
  // 编辑详情未加载成功时不提交，避免发出无编号的修改
  if (props.id != null && !formData.value.id) {
    return
  }
  const { valid } = await formRef.value.validate()
  if (!valid || !entryEditorRef.value?.validate()) {
    return
  }
  if (!balanced.value) {
    toast.warning('凭证借贷金额不平衡')
    return
  }

  const currentAccountSetId = accountSetId.value
  const { voucherTime } = formData.value
  if (!currentAccountSetId || voucherTime == null) {
    return
  }
  const data: FmsVoucherSaveReqVO = {
    id: formData.value.id,
    accountSetId: currentAccountSetId,
    voucherWordId: formData.value.voucherWordId!,
    voucherNumber: Number(formData.value.voucherNumber),
    voucherTime,
    attachmentCount: Number(formData.value.attachmentCount || 0),
    entries: filledEntries.value.map(entry => ({
      id: entry.id,
      digest: entry.digest.trim(),
      subjectId: entry.subjectId!,
      quantity: entry.quantity,
      unitPrice: entry.unitPrice,
      debitAmount: entry.debitAmount ?? undefined,
      creditAmount: entry.creditAmount ?? undefined,
      auxiliaries: entry.auxiliaries
        .filter(item => item.itemId)
        .map(item => ({ typeId: item.typeId, itemId: item.itemId! })),
    })),
  }
  formLoading.value = true
  try {
    if (formData.value.id) {
      await updateVoucher(data)
      toast.success('修改成功')
    } else {
      await createVoucher(data)
      toast.success('新增成功')
    }
    uni.$emit('fms:voucher:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 打开套用模板弹窗 */
async function handleOpenTemplateApply() {
  const currentAccountSetId = accountSetId.value
  if (!currentAccountSetId) {
    return
  }
  templateList.value = await getSimpleVoucherTemplateList(currentAccountSetId)
  templateSelectVisible.value = true
}

/** 套用凭证模板：模板分录填入当前分录区 */
function handleApplyTemplate(template: FmsVoucherTemplateRespVO) {
  // 模板科目须在当前账套中存在、已启用且为末级科目
  const parentIds = new Set(subjectList.value.map(item => item.parentId))
  const usableSubjectIds = new Set(subjectList.value
    .filter(item => item.status === FMS_SUBJECT_STATUS.ENABLED && !parentIds.has(item.id))
    .map(item => item.id))
  if (template.entries.some(entry => !usableSubjectIds.has(entry.subjectId))) {
    toast.warning('模板包含当前账套不可用的会计科目，暂不能套用')
    return
  }
  formData.value.entries = template.entries.map(entry => ({
    digest: entry.digest,
    subjectId: entry.subjectId,
    quantity: entry.quantity,
    unitPrice: entry.unitPrice,
    debitAmount: entry.debitAmount,
    creditAmount: entry.creditAmount,
    auxiliaries: (entry.auxiliaries || []).map(item => ({
      typeId: item.typeId,
      itemId: item.itemId,
      name: item.name,
    })),
  }))
  templateSelectVisible.value = false
  toast.success(`已套用凭证模板“${template.name}”`)
}

/** 打开保存为模板弹窗：先复用分录校验与借贷平衡校验 */
async function handleOpenTemplateSave() {
  const currentAccountSetId = accountSetId.value
  if (!currentAccountSetId || !entryEditorRef.value?.validate()) {
    return
  }
  if (!balanced.value) {
    toast.warning('凭证借贷金额不平衡')
    return
  }
  if (templateCategories.value.length === 0) {
    templateCategories.value = await getSimpleVoucherTemplateCategoryList(currentAccountSetId)
  }
  templateForm.value = { name: '', categoryId: undefined, saveMoney: false }
  templateSaveVisible.value = true
}

/** 保存当前分录为凭证模板 */
async function handleSaveTemplate() {
  const currentAccountSetId = accountSetId.value
  if (!currentAccountSetId) {
    return
  }
  if (!templateForm.value.name.trim()) {
    toast.warning('请输入模板名称')
    return
  }
  if (!templateForm.value.categoryId) {
    toast.warning('请选择模板分类')
    return
  }
  templateSaveLoading.value = true
  try {
    await createVoucherTemplate({
      accountSetId: currentAccountSetId,
      name: templateForm.value.name.trim(),
      categoryId: templateForm.value.categoryId,
      entries: filledEntries.value.map(entry => ({
        digest: entry.digest.trim(),
        subjectId: entry.subjectId!,
        quantity: templateForm.value.saveMoney ? entry.quantity : undefined,
        unitPrice: templateForm.value.saveMoney ? entry.unitPrice : undefined,
        debitAmount: templateForm.value.saveMoney ? entry.debitAmount : undefined,
        creditAmount: templateForm.value.saveMoney ? entry.creditAmount : undefined,
        auxiliaries: entry.auxiliaries
          .filter(item => item.itemId)
          .map(item => ({ typeId: item.typeId, itemId: item.itemId! })),
      })),
    })
    toast.success('模板保存成功')
    templateSaveVisible.value = false
    uni.$emit('fms:config:voucher-template:reload')
  } finally {
    templateSaveLoading.value = false
  }
}

/** 加载凭证录入依赖的基础数据 */
async function loadBaseData() {
  const currentAccountSetId = accountSetId.value
  if (!currentAccountSetId) {
    return
  }
  const [wordList, subjects, auxiliaryTypes] = await Promise.all([
    getSimpleVoucherWordList(currentAccountSetId),
    getSimpleSubjectList(currentAccountSetId),
    getSimpleAuxiliaryTypeList(currentAccountSetId),
    fmsStore.loadCurrentMonth(),
  ])
  voucherWordList.value = wordList
  subjectList.value = subjects
  auxiliaryTypeList.value = auxiliaryTypes
}

/** 账套变化后重载基础数据并重建表单 */
async function handleAccountSetChange() {
  // 先清空旧账套的凭证，避免加载期间带旧编号提交
  detail.value = undefined
  formData.value = { attachmentCount: 0, entries: [] }
  await loadBaseData()
  if (props.id != null) {
    await getDetail()
  } else {
    await initCreate()
  }
}

/** 初始化 */
onMounted(async () => {
  await fmsStore.loadAccountSetList()
  await loadBaseData()
  if (props.id != null) {
    await getDetail()
  } else {
    await initCreate()
  }
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar :title="title" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 账套切换 -->
    <view class="p-24rpx pb-0">
      <AccountSetSwitch @change="handleAccountSetChange" />
    </view>

    <template v-if="fmsStore.accountSet">
      <!-- 表单区域 -->
      <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
        <wd-form ref="formRef" :model="formData" :schema="formSchema">
          <wd-cell-group border>
            <wd-cell v-if="detail" title="审核状态">
              <wd-tag :type="detail.status === FMS_VOUCHER_STATUS.APPROVED ? 'success' : 'warning'" plain>
                {{ detail.status === FMS_VOUCHER_STATUS.APPROVED ? '已审核' : '待审核' }}
              </wd-tag>
            </wd-cell>
            <VoucherWordFormPicker
              v-model="formData.voucherWordId"
              prop="voucherWordId"
              :disabled="readOnly"
              @confirm="refreshVoucherNumber"
            />
            <wd-form-item title="凭证号" title-width="220rpx" prop="voucherNumber" center>
              <wd-input-number v-model="formData.voucherNumber" allow-null :min="1" :precision="0" :update-on-init="false" :disabled="readOnly" />
            </wd-form-item>
            <wd-form-item
              title="凭证日期"
              title-width="220rpx"
              prop="voucherTime"
              :disabled="readOnly"
              is-link
              :value="formatDate(formData.voucherTime)"
              placeholder="请选择凭证日期"
              @click="dateVisible = true"
            />
            <wd-datetime-picker
              v-model:visible="dateVisible"
              :model-value="formData.voucherTime ?? ''"
              title="请选择凭证日期"
              type="date"
              :min-date="minVoucherDate"
              :disabled="readOnly"
              @update:model-value="formData.voucherTime = $event === '' ? undefined : $event"
              @confirm="refreshVoucherNumber"
            />
            <wd-form-item title="附单据" title-width="220rpx" prop="attachmentCount" center>
              <view class="flex items-center justify-end gap-12rpx">
                <wd-input-number v-model="formData.attachmentCount" :min="0" :precision="0" :disabled="readOnly" />
                <text class="text-28rpx text-[#666]">张</text>
              </view>
            </wd-form-item>
          </wd-cell-group>

          <!-- 凭证分录 -->
          <view class="flex items-center justify-between px-24rpx py-16rpx">
            <text class="text-28rpx text-[#333] font-semibold">凭证分录</text>
            <view v-if="!props.id && !readOnly" class="flex gap-16rpx">
              <wd-button size="small" variant="plain" @click="handleOpenTemplateApply">
                套用模板
              </wd-button>
              <wd-button
                v-if="hasAccessByCodes(['fms:config:voucher-template:create'])"
                size="small"
                variant="plain"
                @click="handleOpenTemplateSave"
              >
                保存为模板
              </wd-button>
            </view>
          </view>
          <view class="px-24rpx">
            <VoucherEntryForm
              ref="entryEditorRef"
              v-model="formData.entries"
              :account-set-id="accountSetId"
              :subjects="subjectList"
              :auxiliary-types="auxiliaryTypeList"
              :disabled="readOnly"
            />
          </view>

          <!-- 借贷合计 -->
          <view class="mt-24rpx">
            <wd-cell-group border>
              <wd-cell title="借方合计" :value="formatFmsAmount(debitTotal)" />
              <wd-cell title="贷方合计" :value="formatFmsAmount(creditTotal)" />
              <wd-cell title="合计大写" :value="balanced ? formatFmsUppercaseMoney(debitTotal) : ''" />
              <wd-cell v-if="!balanced" title="平衡状态">
                <text class="text-28rpx text-[#ee0a24]">借贷不平衡</text>
              </wd-cell>
            </wd-cell-group>
          </view>
        </wd-form>

        <!-- 底部留白：避免内容被固定操作栏遮挡 -->
        <view class="h-160rpx" />
      </scroll-view>

      <!-- 底部保存按钮 -->
      <view v-if="!readOnly" class="yd-detail-footer">
        <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
          保存
        </wd-button>
      </view>

      <!-- 套用模板弹窗 -->
      <wd-popup
        v-model="templateSelectVisible"
        position="bottom"
        safe-area-inset-bottom
        custom-style="height: 70vh; border-radius: 24rpx 24rpx 0 0;"
      >
        <view class="h-full flex flex-col bg-[#f5f5f5]">
          <view class="flex items-center justify-between bg-white px-24rpx py-20rpx">
            <wd-button variant="plain" size="small" @click="templateSelectVisible = false">
              取消
            </wd-button>
            <view class="text-32rpx text-[#333] font-semibold">
              套用模板
            </view>
            <view class="w-96rpx" />
          </view>
          <scroll-view scroll-y class="min-h-0 flex-1">
            <view class="p-24rpx">
              <view
                v-for="template in templateList"
                :key="template.id"
                class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
                @click="handleApplyTemplate(template)"
              >
                <view class="text-28rpx text-[#333]">
                  {{ template.name }}
                </view>
                <view class="mt-8rpx text-24rpx text-[#999]">
                  {{ template.categoryName || '未分类' }}
                </view>
              </view>
              <view v-if="templateList.length === 0" class="py-100rpx text-center">
                <wd-empty icon="content" tip="暂无凭证模板" />
              </view>
            </view>
          </scroll-view>
        </view>
      </wd-popup>

      <!-- 保存为模板弹窗 -->
      <wd-popup v-model="templateSaveVisible" position="bottom" safe-area-inset-bottom custom-style="border-radius: 24rpx 24rpx 0 0;">
        <view class="p-32rpx">
          <view class="mb-24rpx text-center text-32rpx text-[#333] font-semibold">
            保存为模板
          </view>
          <view class="mb-24rpx">
            <view class="mb-16rpx text-28rpx text-[#666]">
              模板名称
            </view>
            <wd-input v-model="templateForm.name" clearable placeholder="请输入模板名称" :maxlength="255" />
          </view>
          <view class="mb-32rpx">
            <view class="mb-16rpx text-28rpx text-[#666]">
              模板分类
            </view>
            <wd-radio-group v-model="templateForm.categoryId" type="button">
              <wd-radio v-for="item in templateCategories" :key="item.id" :value="item.id">
                {{ item.name }}
              </wd-radio>
            </wd-radio-group>
          </view>
          <view class="mb-32rpx">
            <wd-checkbox v-model="templateForm.saveMoney">
              保留数量、单价和借贷金额
            </wd-checkbox>
          </view>
          <wd-button type="primary" block :loading="templateSaveLoading" @click="handleSaveTemplate">
            确 定
          </wd-button>
        </view>
      </wd-popup>
    </template>
  </view>
</template>
