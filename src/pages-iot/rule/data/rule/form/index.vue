<!-- 数据流转规则新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { IotDeviceRespVO } from '@/api/iot/device/device'
import type { IotProductRespVO } from '@/api/iot/product/product'
import type { IotDataRuleSaveReqVO } from '@/api/iot/rule/data/rule'
import type { IotDataSinkRespVO } from '@/api/iot/rule/data/sink'
import type { IotThingModelRespVO } from '@/api/iot/thing-model'

import { computed, onMounted, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleDeviceList } from '@/api/iot/device/device'
import { createDataRule, getDataRule, updateDataRule } from '@/api/iot/rule/data/rule'
import { getSimpleDataSinkList } from '@/api/iot/rule/data/sink'
import { getSimpleProductList } from '@/api/iot/product/product'
import { getThingModelList } from '@/api/iot/thing-model'
import { getIntDictOptions } from '@/hooks/useDict'
import DeviceFormPicker from '@/pages-iot/device/device/components/device-form-picker.vue'
import ProductFormPicker from '@/pages-iot/product/product/components/product-form-picker.vue'
import DataSinkFormPicker from '@/pages-iot/rule/data/sink/components/data-sink-form-picker.vue'
import ThingModelFormPicker from '@/pages-iot/thing-model/components/thing-model-form-picker.vue'
import { getAllIdentifierLabel } from '@/pages-iot/utils'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE, IOT_ALL_DEVICE_OPTION, IotDeviceMessageMethodEnum, IoTThingModelTypeEnum } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}数据流转规则`)
const formLoading = ref(false)
const formData = ref<IotDataRuleSaveReqVO>({
  id: undefined,
  name: '',
  description: '',
  status: CommonStatusEnum.ENABLE,
  sourceConfigs: [],
  sinkIds: [],
})
const sourceConfigs = ref<any[]>([])
const sinkOptions = ref<IotDataSinkRespVO[]>([]) // 数据目的选项
const productOptions = ref<IotProductRespVO[]>([])
const deviceOptions = ref<IotDeviceRespVO[]>([])
const thingModelCache = ref<Record<string, IotThingModelRespVO[]>>({})
const formSchema = createFormSchema({
  name: [{ required: true, message: '规则名称不能为空' }],
  status: [{ required: true, message: '规则状态不能为空' }],
  sinkIds: [{ required: true, message: '数据目的不能为空' }],
  sourceConfigs: [{ required: true, message: '数据源不能为空' }],
})
const formRef = ref<FormInstance>()
const upstreamMethodOptions = computed(() => Object.values(IotDeviceMessageMethodEnum).filter(item => item.upstream))

watch(
  sourceConfigs,
  (items) => {
    items.forEach((item) => {
      if (shouldShowIdentifierSelect(item) && item.productId) {
        loadThingModel(item.productId)
      }
    })
  },
  { deep: true },
)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-iot/rule/data/rule/index')
}

/** 加载数据流转规则详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    formData.value = await getDataRule(id)
  } catch (error) {
    handleBack()
    throw error
  }
  sourceConfigs.value = [...(formData.value.sourceConfigs || [])]
  sourceConfigs.value.forEach((item) => {
    if (shouldShowIdentifierSelect(item) && item.productId) {
      loadThingModel(item.productId)
    }
  })
}

/** 添加数据源 */
function handleSourceAdd() {
  sourceConfigs.value.push({
    productId: undefined,
    deviceId: 0,
    method: undefined,
    identifier: undefined,
  })
}

/** 移除数据源 */
function handleSourceRemove(index: number) {
  sourceConfigs.value.splice(index, 1)
}

/** 数据源产品变更 */
function handleSourceProductChange(item: any) {
  item.deviceId = 0
  item.method = undefined
  item.identifier = undefined
}

/** 数据源消息变更 */
function handleSourceMethodChange(item: any) {
  item.identifier = undefined
  if (shouldShowIdentifierSelect(item) && item.productId) {
    loadThingModel(item.productId)
  }
}

/** 获取设备选项 */
function getDeviceOptions(productId?: number) {
  const id = parseId(productId)
  const devices = id ? deviceOptions.value.filter(item => item.productId === id) : []
  return [
    IOT_ALL_DEVICE_OPTION,
    ...devices,
  ]
}

/** 是否需要选择标识符 */
function shouldShowIdentifierSelect(row: any) {
  return [
    IotDeviceMessageMethodEnum.EVENT_POST.method,
    IotDeviceMessageMethodEnum.PROPERTY_POST.method,
  ].includes(row.method)
}

/** 加载物模型 */
async function loadThingModel(productId?: number) {
  const id = parseId(productId)
  if (!id) {
    return
  }
  const key = String(id)
  if (thingModelCache.value[key]) {
    return
  }
  thingModelCache.value[key] = await getThingModelList({ productId: id })
}

/** 获取物模型标识符选项 */
function getThingModelOptions(row: any) {
  if (!row.productId || !shouldShowIdentifierSelect(row)) {
    return []
  }
  const list = thingModelCache.value[String(row.productId)] || []
  const targetType = row.method === IotDeviceMessageMethodEnum.EVENT_POST.method
    ? IoTThingModelTypeEnum.EVENT
    : IoTThingModelTypeEnum.PROPERTY
  return [
    { label: getAllIdentifierLabel(row.method), value: '' }, // 选中后清空标识符，转发全部
    ...list
      .filter(item => item.type === targetType)
      .map(item => ({
        label: `${item.name || item.identifier} (${item.identifier})`,
        value: item.identifier,
      })),
  ]
}

/** 校验数据源 */
function validateSourceConfigs() {
  if (sourceConfigs.value.length === 0) {
    toast.warning('请至少添加一个数据源')
    return false
  }
  const invalidIndex = sourceConfigs.value.findIndex(item =>
    !item.productId || (item.deviceId === undefined || item.deviceId === null) || !item.method)
  if (invalidIndex >= 0) {
    toast.warning(`请完善数据源 ${invalidIndex + 1}`)
    return false
  }
  return true
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value?.id) {
    return
  }
  formData.value.sourceConfigs = sourceConfigs.value
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  if (!validateSourceConfigs()) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = { ...formData.value, sourceConfigs: sourceConfigs.value }
    if (formData.value.id) {
      await updateDataRule(data)
      toast.success('修改成功')
    } else {
      await createDataRule(data)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('iot:data-rule:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  const [sinks, products, devices] = await Promise.all([
    getSimpleDataSinkList(),
    getSimpleProductList(),
    getSimpleDeviceList(),
  ])
  sinkOptions.value = sinks
  productOptions.value = products
  deviceOptions.value = devices
  await getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar :title="title" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 表单区域 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="规则名称" title-width="200rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入规则名称" clearable />
          </wd-form-item>
          <wd-form-item title="规则状态" title-width="200rpx" center prop="status">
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
          <DataSinkFormPicker v-model="formData.sinkIds" prop="sinkIds" :columns="sinkOptions" />
          <wd-form-item title="规则描述" title-width="200rpx" prop="description">
            <wd-textarea v-model="formData.description" placeholder="请输入规则描述" :maxlength="200" show-word-limit />
          </wd-form-item>
        </wd-cell-group>

        <view class="mt-24rpx px-24rpx">
          <view class="mb-16rpx flex items-center justify-between">
            <view class="text-30rpx text-[#333] font-semibold">
              数据源
            </view>
            <wd-button size="small" type="primary" @click="handleSourceAdd">
              添加数据源
            </wd-button>
          </view>

          <view v-if="sourceConfigs.length === 0" class="rounded-12rpx bg-white py-56rpx text-center text-28rpx text-[#999]">
            暂无数据源配置
          </view>

          <view v-for="(item, index) in sourceConfigs" :key="index" class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
            <view class="mb-16rpx flex items-center justify-between">
              <view class="text-28rpx text-[#333] font-semibold">
                数据源 {{ index + 1 }}
              </view>
              <wd-button size="small" type="danger" variant="plain" @click="handleSourceRemove(index)">
                删除
              </wd-button>
            </view>
            <ProductFormPicker
              v-model="item.productId"
              label="产品"
              label-width="180rpx"
              placeholder="请选择产品"
              :columns="productOptions"
              @update:model-value="handleSourceProductChange(item)"
            />
            <DeviceFormPicker
              v-model="item.deviceId"
              label="设备"
              label-width="180rpx"
              placeholder="请选择设备"
              :columns="getDeviceOptions(item.productId)"
            />
            <yd-form-picker
              v-model="item.method"
              label="消息"
              :columns="upstreamMethodOptions"
              label-key="name"
              value-key="method"
              placeholder="请选择消息"
              label-width="180rpx"
              @update:model-value="handleSourceMethodChange(item)"
            />
            <ThingModelFormPicker
              v-if="shouldShowIdentifierSelect(item)"
              v-model="item.identifier"
              label="标识符"
              :columns="getThingModelOptions(item)"
              label-key="label"
              value-key="value"
              :placeholder="getAllIdentifierLabel(item.method)"
              label-width="180rpx"
            />
          </view>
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
