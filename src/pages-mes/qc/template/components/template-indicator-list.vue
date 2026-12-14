<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesMdUnitMeasureRespVO } from '@/api/mes/md/unit-measure'
import type { MesQcIndicatorRespVO } from '@/api/mes/qc/indicator'
import type { MesQcTemplateIndicatorRespVO, MesQcTemplateIndicatorSaveReqVO } from '@/api/mes/qc/template/indicator'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, onUnmounted, ref } from 'vue'

import {
  createTemplateIndicator,
  deleteTemplateIndicator,
  getTemplateIndicator,
  getTemplateIndicatorPage,
  updateTemplateIndicator,
} from '@/api/mes/qc/template/indicator'
import { useAccess } from '@/hooks/useAccess'
import UnitMeasurePicker from '@/pages-mes/md/unitmeasure/components/unit-measure-picker.vue'
import QcIndicatorPicker from '@/pages-mes/qc/indicator/components/qc-indicator-picker.vue'
import { DICT_TYPE } from '@/utils/constants'
import { formatDisplayValue } from '@/utils/format'
import { createFormSchema } from '@/utils/wot'

const props = withDefaults(defineProps<{
  templateId: number
  showTitle?: boolean
}>(), {
  showTitle: true,
})
const PAGE_SIZE = 20

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const list = ref<MesQcTemplateIndicatorRespVO[]>([])
const total = ref(0)
const pageNo = ref(0) // 已成功加载的页码
const loading = ref(false)
const loadFailed = ref(false)
const formVisible = ref(false)
const formLoading = ref(false)
const editingId = ref<number>()
const formRef = ref<FormInstance>()
const indicatorPickerRef = ref<InstanceType<typeof QcIndicatorPicker>>()
const unitPickerRef = ref<InstanceType<typeof UnitMeasurePicker>>()
const selectedIndicator = ref<MesQcIndicatorRespVO>()
const selectedUnit = ref<MesMdUnitMeasureRespVO>()
const formData = ref<Partial<MesQcTemplateIndicatorSaveReqVO & Pick<MesQcTemplateIndicatorRespVO, 'indicatorName' | 'indicatorCode' | 'unitMeasureName' | 'indicatorType' | 'indicatorTool'>>>({
  templateId: props.templateId,
})

const formSchema = createFormSchema({
  indicatorId: [{ required: true, message: '质检指标不能为空' }],
})
const canLoadMore = computed(() => {
  return loadFailed.value || pageNo.value * PAGE_SIZE < total.value
})

const indicatorDisplay = computed(() => {
  return selectedIndicator.value
    ? `${selectedIndicator.value.name}（${selectedIndicator.value.code}）`
    : formData.value.indicatorName
      ? `${formData.value.indicatorName}（${formData.value.indicatorCode || ''}）`
      : ''
})

const unitDisplay = computed(() => {
  return selectedUnit.value?.name || formData.value.unitMeasureName || ''
})

/** 重置检测指标项分页 */
function resetList() {
  list.value = []
  total.value = 0
  pageNo.value = 0
  loadFailed.value = false
}

/** 加载下一页检测指标项 */
async function loadNextPage() {
  if (!props.templateId) {
    return
  }
  const nextPageNo = pageNo.value + 1
  loading.value = true
  loadFailed.value = false
  try {
    const data = await getTemplateIndicatorPage({
      pageNo: nextPageNo,
      pageSize: PAGE_SIZE,
      templateId: props.templateId,
    })
    list.value = nextPageNo === 1 ? data.list : [...list.value, ...data.list]
    total.value = data.total
    pageNo.value = nextPageNo
  } catch {
    loadFailed.value = true
  } finally {
    loading.value = false
  }
}

/** 刷新检测指标项 */
async function loadList() {
  resetList()
  await loadNextPage()
}

/** 重置表单 */
function resetForm() {
  editingId.value = undefined
  selectedIndicator.value = undefined
  selectedUnit.value = undefined
  formData.value = {
    templateId: props.templateId,
  }
}

/** 新增检测指标项 */
function handleAdd() {
  resetForm()
  formVisible.value = true
}

/** 编辑检测指标项 */
async function handleEdit(item: MesQcTemplateIndicatorRespVO) {
  resetForm()
  formVisible.value = true
  const data = await getTemplateIndicator(item.id)
  editingId.value = data.id
  formData.value = { ...data }
}

/** 选择质检指标 */
function handleIndicatorConfirm(item: MesQcIndicatorRespVO) {
  selectedIndicator.value = item
  formData.value.indicatorId = item.id
  formData.value.indicatorCode = item.code
  formData.value.indicatorName = item.name
  formData.value.indicatorType = item.type
  formData.value.indicatorTool = item.tool || ''
}

/** 选择计量单位 */
function handleUnitConfirm(item: MesMdUnitMeasureRespVO) {
  if (!item.id) {
    return
  }
  selectedUnit.value = item
  formData.value.unitMeasureId = item.id
  formData.value.unitMeasureName = item.name
}

/** 构造提交数据 */
function buildSubmitData(): MesQcTemplateIndicatorSaveReqVO {
  return {
    ...formData.value,
    templateId: props.templateId,
  } as MesQcTemplateIndicatorSaveReqVO
}

/** 提交检测指标项 */
async function handleSubmit() {
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    const data = buildSubmitData()
    if (editingId.value) {
      await updateTemplateIndicator(data)
      toast.success('修改成功')
    } else {
      await createTemplateIndicator(data)
      toast.success('新增成功')
    }
    formVisible.value = false
    loadList()
  } finally {
    formLoading.value = false
  }
}

/** 删除检测指标项 */
async function handleDelete(item: MesQcTemplateIndicatorRespVO) {
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除检测指标项「${item.indicatorName || item.indicatorCode || item.id}」吗？`,
    })
  } catch {
    return
  }
  await deleteTemplateIndicator(item.id)
  toast.success('删除成功')
  loadList()
}

/** 格式化带单位的数值：数值为空时不显示单位 */
function formatValueWithUnit(value: unknown, unit?: string) {
  const text = formatDisplayValue(value)
  return text && unit ? `${text} ${unit}` : text
}

/** 格式化误差范围：仅上下限都有值时显示 ~ */
function formatThresholdRange(min: unknown, max: unknown) {
  return [formatDisplayValue(min), formatDisplayValue(max)].filter(Boolean).join(' ~ ')
}

/** 初始化 */
onMounted(() => {
  uni.$on('mes:qc:template:reload', loadList)
  loadList()
})

/** 卸载 */
onUnmounted(() => {
  uni.$off('mes:qc:template:reload', loadList)
})
</script>

<template>
  <view class="mt-24rpx bg-white">
    <view v-if="showTitle" class="flex items-center justify-between border-b border-[#f5f5f5] px-24rpx py-20rpx">
      <view class="text-30rpx text-[#333] font-semibold">
        检测指标项
      </view>
      <wd-button
        v-if="hasAccessByCodes(['mes:qc-template:create'])"
        size="small"
        type="primary"
        variant="plain"
        @click="handleAdd"
      >
        新增
      </wd-button>
    </view>
    <view v-if="loading && list.length === 0" class="p-24rpx text-28rpx text-[#999]">
      加载中...
    </view>
    <view v-else-if="list.length === 0" class="p-24rpx text-28rpx text-[#999]">
      暂无检测指标项
    </view>
    <view v-else class="p-24rpx">
      <view
        v-for="item in list"
        :key="item.id"
        class="mb-20rpx rounded-12rpx bg-[#f8f9fb] p-20rpx last:mb-0"
      >
        <view class="mb-12rpx flex items-start justify-between gap-16rpx">
          <view class="min-w-0 flex-1">
            <view class="truncate text-28rpx text-[#333] font-semibold">
              {{ item.indicatorName }}
            </view>
            <view class="mt-6rpx truncate text-24rpx text-[#999]">
              {{ item.indicatorCode }}
            </view>
          </view>
          <dict-tag v-if="item.indicatorType != null" :type="DICT_TYPE.MES_INDICATOR_TYPE" :value="item.indicatorType" />
        </view>
        <view class="mb-8rpx text-26rpx text-[#666]">
          <text class="text-[#999]">检测工具：</text>{{ item.indicatorTool }}
        </view>
        <view class="mb-8rpx text-26rpx text-[#666]">
          <text class="text-[#999]">检测方法：</text>{{ item.checkMethod }}
        </view>
        <view class="mb-8rpx text-26rpx text-[#666]">
          <text class="text-[#999]">标准值：</text>{{ formatValueWithUnit(item.standardValue, item.unitMeasureName) }}
        </view>
        <view class="mb-16rpx text-26rpx text-[#666]">
          <text class="text-[#999]">误差范围：</text>{{ formatThresholdRange(item.thresholdMin, item.thresholdMax) }}
        </view>
        <view v-if="hasAccessByCodes(['mes:qc-template:update'])" class="flex gap-16rpx">
          <wd-button class="flex-1" size="small" variant="plain" @click="handleEdit(item)">
            编辑
          </wd-button>
          <wd-button class="flex-1" size="small" type="danger" variant="plain" @click="handleDelete(item)">
            删除
          </wd-button>
        </view>
      </view>
    </view>
    <view v-if="canLoadMore" class="border-t border-[#f5f5f5] px-24rpx py-20rpx text-center">
      <wd-button size="small" type="primary" variant="plain" :loading="loading" @click="loadNextPage">
        {{ loadFailed ? '重新加载' : `加载更多（已加载 ${list.length} / 共 ${total} 条）` }}
      </wd-button>
    </view>
    <view
      v-else-if="list.length > 0"
      class="border-t border-[#f5f5f5] px-24rpx py-20rpx text-center text-24rpx text-[#999]"
    >
      已加载全部 {{ total }} 条
    </view>

    <!-- 检测指标项表单 -->
    <wd-popup
      v-model="formVisible"
      position="bottom"
      safe-area-inset-bottom
      custom-style="height: 88vh; border-radius: 24rpx 24rpx 0 0;"
    >
      <view class="h-full flex flex-col bg-[#f5f5f5]">
        <view class="flex items-center justify-between bg-white px-24rpx py-20rpx">
          <wd-button variant="plain" size="small" @click="formVisible = false">
            取消
          </wd-button>
          <view class="text-32rpx text-[#333] font-semibold">
            {{ editingId ? '编辑检测指标项' : '新增检测指标项' }}
          </view>
          <wd-button size="small" type="primary" :loading="formLoading" @click="handleSubmit">
            保存
          </wd-button>
        </view>

        <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
          <wd-form ref="formRef" :model="formData" :schema="formSchema">
            <wd-cell-group border>
              <wd-form-item title="质检指标" title-width="220rpx" prop="indicatorId" is-link :value="indicatorDisplay" placeholder="请选择质检指标" @click="indicatorPickerRef?.open(formData.indicatorId)" />
              <wd-form-item title="标准值" title-width="220rpx" prop="standardValue">
                <wd-input-number v-model="formData.standardValue" allow-null :min="-999999999" :max="999999999" :precision="4" />
              </wd-form-item>
              <wd-form-item title="计量单位" title-width="220rpx" prop="unitMeasureId" is-link :value="unitDisplay" placeholder="请选择计量单位" @click="unitPickerRef?.open(formData.unitMeasureId)" />
              <wd-form-item title="误差上限" title-width="220rpx" prop="thresholdMax">
                <wd-input-number v-model="formData.thresholdMax" allow-null :min="-999999999" :max="999999999" :precision="4" />
              </wd-form-item>
              <wd-form-item title="误差下限" title-width="220rpx" prop="thresholdMin">
                <wd-input-number v-model="formData.thresholdMin" allow-null :min="-999999999" :max="999999999" :precision="4" />
              </wd-form-item>
              <wd-form-item title="检测方法" title-width="220rpx" prop="checkMethod">
                <wd-textarea v-model="formData.checkMethod" placeholder="请输入检测方法" :maxlength="500" show-word-limit clearable />
              </wd-form-item>
              <wd-form-item title="说明图URL" title-width="220rpx" prop="docUrl">
                <wd-input v-model="formData.docUrl" placeholder="请输入说明图URL" clearable />
              </wd-form-item>
              <wd-form-item title="备注" title-width="220rpx" prop="remark">
                <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="200" show-word-limit clearable />
              </wd-form-item>
            </wd-cell-group>
          </wd-form>
          <view class="h-48rpx" />
        </scroll-view>
      </view>
    </wd-popup>

    <wd-fab v-if="!showTitle && hasAccessByCodes(['mes:qc-template:create'])" position="right-bottom" type="primary" :expandable="false" @click="handleAdd" />
    <QcIndicatorPicker ref="indicatorPickerRef" @confirm="handleIndicatorConfirm" />
    <UnitMeasurePicker ref="unitPickerRef" @confirm="handleUnitConfirm" />
  </view>
</template>
