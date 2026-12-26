<!-- 设备 Modbus 配置页 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { IotDeviceRespVO } from '@/api/iot/device/device'
import type { IotDeviceModbusConfigRespVO, IotDeviceModbusConfigSaveReqVO } from '@/api/iot/device/modbus/config'
import type { IotDeviceModbusPointPageReqVO, IotDeviceModbusPointRespVO, IotDeviceModbusPointSaveReqVO } from '@/api/iot/device/modbus/point'
import type { IotProductRespVO } from '@/api/iot/product/product'
import type { IotThingModelRespVO } from '@/api/iot/thing-model'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, reactive, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getDevice } from '@/api/iot/device/device'
import { getDeviceModbusConfig, saveDeviceModbusConfig } from '@/api/iot/device/modbus/config'
import { createDeviceModbusPoint, deleteDeviceModbusPoint, getDeviceModbusPoint, getDeviceModbusPointPage, updateDeviceModbusPoint } from '@/api/iot/device/modbus/point'
import { getProduct } from '@/api/iot/product/product'
import { getThingModelList } from '@/api/iot/thing-model'
import { useAccess } from '@/hooks/useAccess'
import { getIntDictOptions } from '@/hooks/useDict'
import ThingModelFormPicker from '@/pages-iot/thing-model/components/thing-model-form-picker.vue'
import { delay, getTopPopupModalStyle, getTopPopupStyle, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE, getByteOrderOptions, getModbusFunctionCodeLabel, IoTThingModelTypeEnum, ModbusFunctionCodeEnum, ModbusFunctionCodeOptions, ModbusRawDataTypeEnum, ModbusRawDataTypeOptions, ProtocolTypeEnum } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ deviceId?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const dialog = useDialog()
const { hasAccessByCodes } = useAccess()

const deviceData = ref<IotDeviceRespVO>()
const productData = ref<IotProductRespVO>()
const modbusConfig = ref<IotDeviceModbusConfigRespVO>() // 连接配置
const thingModelList = ref<IotThingModelRespVO[]>([])
const pointList = ref<IotDeviceModbusPointRespVO[]>([])
const pagingRef = ref<ZPagingRef<IotDeviceModbusPointRespVO>>()
const visible = ref(false)
const functionCodeSearchPickerRef = ref<YdSearchPickerExpose>()
const statusSearchPickerRef = ref<YdSearchPickerExpose>()
const queryParams = ref<IotDeviceModbusPointPageReqVO>({})
const formData = reactive({
  name: undefined as string | undefined,
  identifier: undefined as string | undefined,
  functionCode: undefined as number | undefined,
  status: undefined as number | undefined,
})
const isClient = computed(() => productData.value?.protocolType === ProtocolTypeEnum.MODBUS_TCP_CLIENT) // Client 模式
const isServer = computed(() => productData.value?.protocolType === ProtocolTypeEnum.MODBUS_TCP_SERVER) // Server 模式
const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.name) {
    conditions.push(`属性:${formData.name}`)
  }
  if (formData.identifier) {
    conditions.push(`标识符:${formData.identifier}`)
  }
  if (formData.functionCode !== undefined) {
    conditions.push(`功能码:${functionCodeSearchPickerRef.value?.format(formData.functionCode) || formData.functionCode}`)
  }
  if (formData.status !== undefined) {
    conditions.push(`状态:${statusSearchPickerRef.value?.format(formData.status) || formData.status}`)
  }
  return conditions.length ? conditions.join(' | ') : '搜索 Modbus 点位'
})

// ========== 连接配置表单 ==========

const configVisible = ref(false) // 连接配置弹窗显示状态
const configLoading = ref(false) // 连接配置提交状态
const configFormRef = ref<FormInstance>() // 连接配置表单引用
const configFormData = ref<IotDeviceModbusConfigSaveReqVO>(buildDefaultConfig()) // 连接配置表单数据
const configFormSchema = createFormSchema(() => {
  const rules: Record<string, any[]> = {
    slaveId: [{ required: true, message: '请输入从站地址' }],
    status: [{ required: true, message: '请选择状态' }],
  }
  if (isClient.value) {
    rules.ip = [{ required: true, message: '请输入 IP 地址' }]
    rules.port = [{ required: true, message: '请输入端口' }]
    rules.timeout = [{ required: true, message: '请输入连接超时时间' }]
    rules.retryInterval = [{ required: true, message: '请输入重试间隔' }]
  }
  if (isServer.value) {
    rules.mode = [{ required: true, message: '请选择工作模式' }]
    rules.frameFormat = [{ required: true, message: '请选择帧格式' }]
  }
  return rules
}) // 连接配置校验：Client/Server 字段差异

// ========== 点位表单 ==========

const pointVisible = ref(false)
const pointLoading = ref(false)
const pointTitle = ref('')
const pointFormRef = ref<FormInstance>()
type ModbusPointFormData = IotDeviceModbusPointSaveReqVO & Pick<IotDeviceModbusPointRespVO, 'identifier' | 'name'>
const pointFormData = ref<ModbusPointFormData>(buildDefaultPoint())
const pointFormSchema = createFormSchema({
  thingModelId: [{ required: true, message: '请选择物模型属性' }],
  functionCode: [{ required: true, message: '请选择功能码' }],
  registerAddress: [{ required: true, message: '请输入寄存器地址' }, { type: 'number', min: 0, max: 65535 }],
  registerCount: [{ required: true, message: '请输入寄存器数量' }],
  rawDataType: [{ required: true, message: '请选择数据类型' }],
  byteOrder: [{ required: true, message: '请选择字节序' }],
  pollInterval: [{ required: true, message: '请输入轮询间隔' }],
  status: [{ required: true, message: '请选择状态' }],
})

const propertyOptions = computed(() => thingModelList.value
  .filter(item => item.type === IoTThingModelTypeEnum.PROPERTY)
  .map(item => ({ id: item.id!, label: `${item.name} (${item.identifier})` }))) // 属性类型物模型选项（下拉用）
const rawDataTypeColumns = computed(() => ModbusRawDataTypeOptions.map(item => ({ value: item.value, label: `${item.label} - ${item.description}` }))) // 数据类型下拉项
const byteOrderColumns = computed(() => getByteOrderOptions(pointFormData.value.rawDataType).map(item => ({ value: item.value, label: `${item.label} - ${item.description}` }))) // 字节序下拉项（随数据类型变化）
const registerAddressHex = computed(() => {
  const address = pointFormData.value.registerAddress
  if (address === undefined || address === null) {
    return ''
  }
  return `0x${address.toString(16).toUpperCase().padStart(4, '0')}`
})
const showBitIndex = computed(() => {
  const functionCode = pointFormData.value.functionCode
  return (functionCode === ModbusFunctionCodeEnum.READ_HOLDING_REGISTERS || functionCode === ModbusFunctionCodeEnum.READ_INPUT_REGISTERS)
    && pointFormData.value.rawDataType === ModbusRawDataTypeEnum.BOOLEAN
    && pointFormData.value.registerCount === 1
}) // 是否显示位索引：仅 FC03/FC04、BOOLEAN、1 个寄存器的点位，可以取寄存器中的某一位（需求来源：https://t.zsxq.com/Qg5LP）

/** 构造连接配置默认值 */
function buildDefaultConfig(): IotDeviceModbusConfigSaveReqVO {
  return {
    deviceId: parseId(props.deviceId) as number,
    ip: '',
    port: 502,
    slaveId: 1,
    timeout: 3000,
    retryInterval: 10000,
    mode: 1,
    frameFormat: 1,
    status: CommonStatusEnum.ENABLE,
  }
}

/** 构造点位默认值 */
function buildDefaultPoint(): ModbusPointFormData {
  return {
    deviceId: parseId(props.deviceId) as number,
    thingModelId: undefined,
    identifier: '',
    name: '',
    functionCode: undefined,
    registerAddress: undefined,
    registerCount: undefined,
    bitIndex: undefined,
    byteOrder: undefined,
    rawDataType: undefined,
    scale: 1,
    pollInterval: 5000,
    status: CommonStatusEnum.ENABLE,
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus(`/pages-iot/device/device/detail/index?id=${props.deviceId}`)
}

/** 初始化详情 */
async function getDetail() {
  if (!props.deviceId) {
    return
  }
  const data = await getDevice(props.deviceId)
  if (!data) {
    toast.warning('记录不存在或已删除')
    return delay(handleBack)
  }
  deviceData.value = data
  if (data.productId) {
    productData.value = (await getProduct(parseId(data.productId) as number)) ?? undefined
    thingModelList.value = await getThingModelList({ productId: data.productId })
  }
  modbusConfig.value = await getDeviceModbusConfig(props.deviceId)
}

/** 查询点位列表 */
async function queryPointList(pageNo: number, pageSize: number) {
  if (!props.deviceId) {
    pagingRef.value?.completeByTotal([], 0)
    return
  }
  try {
    const data = await getDeviceModbusPointPage({
      ...queryParams.value,
      deviceId: props.deviceId,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 格式化寄存器地址：位点位追加位索引，例如 0x0010.8 */
function formatRegisterAddress(address?: number, bitIndex?: number) {
  if (address === undefined || address === null) {
    return ''
  }
  const hex = `0x${address.toString(16).toUpperCase().padStart(4, '0')}`
  return bitIndex != null ? `${hex}.${bitIndex}` : hex
}

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  queryParams.value = {
    name: formData.name || undefined,
    identifier: formData.identifier || undefined,
    functionCode: formData.functionCode,
    status: formData.status,
  }
  pagingRef.value?.reload()
}

/** 重置按钮操作 */
function handleReset() {
  formData.name = undefined
  formData.identifier = undefined
  formData.functionCode = undefined
  formData.status = undefined
  handleSearch()
}

/** 编辑连接配置 */
function handleEditConfig() {
  configFormData.value = modbusConfig.value?.id
    ? { ...buildDefaultConfig(), ...modbusConfig.value }
    : buildDefaultConfig()
  configVisible.value = true
}

/** 提交连接配置 */
async function handleConfigSubmit() {
  const { valid } = await configFormRef.value.validate()
  if (!valid) {
    return
  }

  configLoading.value = true
  try {
    const data = { ...configFormData.value, deviceId: parseId(props.deviceId) as number }
    await saveDeviceModbusConfig(data)
    toast.success('保存成功')
    configVisible.value = false
    modbusConfig.value = await getDeviceModbusConfig(props.deviceId)
  } finally {
    configLoading.value = false
  }
}

/** 新增点位 */
function handleCreatePoint() {
  pointTitle.value = '新增点位'
  pointFormData.value = buildDefaultPoint()
  pointVisible.value = true
}

/** 编辑点位 */
async function handleEditPoint(item: IotDeviceModbusPointRespVO) {
  pointTitle.value = '编辑点位'
  pointVisible.value = true
  pointLoading.value = true
  try {
    pointFormData.value = await getDeviceModbusPoint(item.id!)
  } finally {
    pointLoading.value = false
  }
}

/** 删除点位 */
async function handleDeletePoint(item: IotDeviceModbusPointRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该点位吗？' })
  } catch {
    return
  }
  await deleteDeviceModbusPoint(item.id!)
  toast.success('删除成功')
  pagingRef.value?.reload()
}

/** 提交点位 */
async function handlePointSubmit() {
  const { valid } = await pointFormRef.value.validate()
  if (!valid) {
    return
  }

  pointLoading.value = true
  try {
    // 位索引隐藏（例如改了功能码、数据类型）或留空（allow-null 清空时为 ''）时不提交，后端会清空
    const bitIndex = pointFormData.value.bitIndex
    const data = {
      ...pointFormData.value,
      deviceId: parseId(props.deviceId) as number,
      bitIndex: showBitIndex.value && Number.isInteger(bitIndex) ? bitIndex : undefined,
    }
    if (data.id) {
      await updateDeviceModbusPoint(data)
      toast.success('更新成功')
    } else {
      await createDeviceModbusPoint(data)
      toast.success('创建成功')
    }
    pointVisible.value = false
    pagingRef.value?.reload()
  } finally {
    pointLoading.value = false
  }
}

/** 物模型属性选择确认：同步标识符、名称 */
function handleThingModelConfirm(value?: number | number[] | string) {
  const thingModel = thingModelList.value.find(item => item.id === value)
  if (thingModel) {
    pointFormData.value.identifier = thingModel.identifier!
    pointFormData.value.name = thingModel.name!
  }
}

/** 数据类型选择确认：自动算寄存器数量、重置字节序 */
function handleRawDataTypeConfirm(value?: string) {
  const option = ModbusRawDataTypeOptions.find(item => item.value === value)
  if (option && option.registerCount > 0) {
    pointFormData.value.registerCount = option.registerCount
  }
  const byteOrderOptions = getByteOrderOptions(value)
  pointFormData.value.byteOrder = byteOrderOptions[0]?.value
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="Modbus 配置" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 连接配置 -->
    <view class="p-24rpx pb-0">
      <view class="mb-16rpx flex items-center justify-between">
        <view class="text-30rpx text-[#333] font-semibold">
          连接配置
        </view>
        <wd-button v-if="hasAccessByCodes(['iot:device:update'])" size="small" variant="plain" @click="handleEditConfig">
          编辑
        </wd-button>
      </view>
      <wd-cell-group border>
        <wd-cell title="协议类型" :value="productData?.protocolType" />
        <template v-if="isClient">
          <wd-cell title="IP 地址" :value="modbusConfig?.ip" />
          <wd-cell title="端口" :value="modbusConfig?.port" />
          <wd-cell title="连接超时" :value="modbusConfig?.timeout ? `${modbusConfig.timeout} ms` : ''" />
          <wd-cell title="重试间隔" :value="modbusConfig?.retryInterval ? `${modbusConfig.retryInterval} ms` : ''" />
        </template>
        <wd-cell title="从站地址" :value="modbusConfig?.slaveId" />
        <template v-if="isServer">
          <wd-cell title="工作模式">
            <dict-tag :type="DICT_TYPE.IOT_MODBUS_MODE" :value="modbusConfig?.mode" />
          </wd-cell>
          <wd-cell title="帧格式">
            <dict-tag :type="DICT_TYPE.IOT_MODBUS_FRAME_FORMAT" :value="modbusConfig?.frameFormat" />
          </wd-cell>
        </template>
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="modbusConfig?.status" />
        </wd-cell>
      </wd-cell-group>
    </view>

    <!-- 点位操作 -->
    <view class="flex items-center gap-16rpx p-24rpx pb-0">
      <view class="flex-1" @click="visible = true">
        <wd-search :placeholder="placeholder" hide-cancel disabled />
      </view>
      <wd-button v-if="hasAccessByCodes(['iot:device:update'])" size="small" type="primary" @click="handleCreatePoint">
        新增点位
      </wd-button>
    </view>

    <!-- 搜索弹窗 -->
    <wd-popup v-model="visible" position="top" :custom-style="getTopPopupStyle()" :modal-style="getTopPopupModalStyle()" @close="visible = false">
      <view class="yd-search-form-container">
        <view class="yd-search-form-item">
          <view class="yd-search-form-label">
            属性名称
          </view>
          <wd-input v-model="formData.name" placeholder="请输入属性名称" clearable />
        </view>
        <view class="yd-search-form-item">
          <view class="yd-search-form-label">
            标识符
          </view>
          <wd-input v-model="formData.identifier" placeholder="请输入标识符" clearable />
        </view>
        <yd-search-picker
          ref="functionCodeSearchPickerRef"
          v-model="formData.functionCode"
          label="功能码"
          :columns="ModbusFunctionCodeOptions"
          all-option
        />
        <yd-search-picker
          ref="statusSearchPickerRef"
          v-model="formData.status"
          label="状态"
          :dict-type="DICT_TYPE.COMMON_STATUS"
          all-option
        />
        <view class="yd-search-form-actions">
          <wd-button class="flex-1" variant="plain" @click="handleReset">
            重置
          </wd-button>
          <wd-button class="flex-1" type="primary" @click="handleSearch">
            搜索
          </wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 点位列表 -->
    <z-paging ref="pagingRef" v-model="pointList" :fixed="false" class="min-h-0 flex-1" :default-page-size="10" :refresher-enabled="true" :inside-more="true" :loading-more-default-as-loading="true" empty-view-text="暂无 Modbus 点位" @query="queryPointList">
      <view class="p-24rpx">
        <view v-for="item in pointList" :key="item.id" class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
          <view class="mb-16rpx flex items-center justify-between gap-16rpx">
            <view class="min-w-0 flex-1 text-32rpx text-[#333] font-semibold">
              {{ item.name || item.identifier }}
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view class="mb-12rpx text-26rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">标识符：</text>{{ item.identifier }}
          </view>
          <view class="mb-12rpx text-26rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">功能码：</text>{{ getModbusFunctionCodeLabel(item.functionCode) }}
          </view>
          <view class="mb-12rpx text-26rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">寄存器地址：</text>{{ formatRegisterAddress(item.registerAddress, item.bitIndex) }}
          </view>
          <view class="mb-12rpx text-26rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">数据类型：</text>{{ item.rawDataType }} / {{ item.byteOrder }}
          </view>
          <view class="mb-16rpx text-24rpx text-[#999]">
            轮询间隔：{{ item.pollInterval ? `${item.pollInterval} ms` : '' }}
          </view>
          <view v-if="hasAccessByCodes(['iot:device:update'])" class="flex justify-end gap-16rpx">
            <wd-button size="small" type="primary" variant="plain" @click="handleEditPoint(item)">
              编辑
            </wd-button>
            <wd-button size="small" type="danger" variant="plain" @click="handleDeletePoint(item)">
              删除
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 连接配置表单弹窗 -->
    <wd-popup v-model="configVisible" position="bottom" safe-area-inset-bottom custom-style="border-radius: 24rpx 24rpx 0 0;">
      <view class="bg-white pb-32rpx">
        <view class="flex items-center justify-between border-b border-[#f5f5f5] px-24rpx py-24rpx">
          <view class="text-32rpx text-[#333] font-semibold">
            编辑连接配置
          </view>
          <wd-icon name="close" size="36rpx" @click="configVisible = false" />
        </view>
        <scroll-view scroll-y class="max-h-60vh">
          <wd-form ref="configFormRef" :model="configFormData" :schema="configFormSchema">
            <wd-cell-group border>
              <template v-if="isClient">
                <wd-form-item title="IP 地址" title-width="200rpx" prop="ip">
                  <wd-input v-model="configFormData.ip" clearable placeholder="请输入服务器 IP 地址" />
                </wd-form-item>
                <wd-form-item title="端口" title-width="200rpx" prop="port">
                  <wd-input-number v-model="configFormData.port" :min="1" :max="65535" />
                </wd-form-item>
              </template>
              <wd-form-item title="从站地址" title-width="200rpx" prop="slaveId">
                <wd-input-number v-model="configFormData.slaveId" :min="1" :max="247" />
              </wd-form-item>
              <template v-if="isClient">
                <wd-form-item title="连接超时(ms)" title-width="200rpx" prop="timeout">
                  <wd-input-number v-model="configFormData.timeout" :min="1000" :step="1000" />
                </wd-form-item>
                <wd-form-item title="重试间隔(ms)" title-width="200rpx" prop="retryInterval">
                  <wd-input-number v-model="configFormData.retryInterval" :min="1000" :step="1000" />
                </wd-form-item>
              </template>
              <template v-if="isServer">
                <wd-form-item title="工作模式" title-width="200rpx" center prop="mode">
                  <wd-radio-group v-model="configFormData.mode" type="button">
                    <wd-radio v-for="dict in getIntDictOptions(DICT_TYPE.IOT_MODBUS_MODE)" :key="dict.value" :value="dict.value">
                      {{ dict.label }}
                    </wd-radio>
                  </wd-radio-group>
                </wd-form-item>
                <wd-form-item title="帧格式" title-width="200rpx" center prop="frameFormat">
                  <wd-radio-group v-model="configFormData.frameFormat" type="button">
                    <wd-radio v-for="dict in getIntDictOptions(DICT_TYPE.IOT_MODBUS_FRAME_FORMAT)" :key="dict.value" :value="dict.value">
                      {{ dict.label }}
                    </wd-radio>
                  </wd-radio-group>
                </wd-form-item>
              </template>
              <wd-form-item title="状态" title-width="200rpx" center prop="status">
                <wd-radio-group v-model="configFormData.status" type="button">
                  <wd-radio v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)" :key="dict.value" :value="dict.value">
                    {{ dict.label }}
                  </wd-radio>
                </wd-radio-group>
              </wd-form-item>
            </wd-cell-group>
          </wd-form>
        </scroll-view>
        <view class="p-24rpx">
          <wd-button type="primary" block :loading="configLoading" @click="handleConfigSubmit">
            保存
          </wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 点位表单弹窗 -->
    <wd-popup v-model="pointVisible" position="bottom" safe-area-inset-bottom custom-style="border-radius: 24rpx 24rpx 0 0;">
      <view class="bg-white pb-32rpx">
        <view class="flex items-center justify-between border-b border-[#f5f5f5] px-24rpx py-24rpx">
          <view class="text-32rpx text-[#333] font-semibold">
            {{ pointTitle }}
          </view>
          <wd-icon name="close" size="36rpx" @click="pointVisible = false" />
        </view>
        <scroll-view scroll-y class="max-h-60vh">
          <wd-form ref="pointFormRef" :model="pointFormData" :schema="pointFormSchema">
            <wd-cell-group border>
              <ThingModelFormPicker
                v-model="pointFormData.thingModelId"
                label="物模型属性" label-width="200rpx" prop="thingModelId"
                :columns="propertyOptions" label-key="label" value-key="id"
                placeholder="请选择物模型属性"
                @update:model-value="handleThingModelConfirm"
              />
              <yd-form-picker
                v-model="pointFormData.functionCode"
                label="功能码" label-width="200rpx" prop="functionCode"
                :columns="ModbusFunctionCodeOptions" placeholder="请选择功能码"
              />
              <wd-form-item title="寄存器地址" title-width="200rpx" prop="registerAddress">
                <wd-input v-model.number="pointFormData.registerAddress" type="number" clearable placeholder="请输入寄存器地址">
                  <template #suffix>
                    <text class="text-[#999]">{{ registerAddressHex }}</text>
                  </template>
                </wd-input>
              </wd-form-item>
              <wd-form-item title="寄存器数量" title-width="200rpx" prop="registerCount">
                <wd-input-number v-model="pointFormData.registerCount" :min="1" :max="125" />
              </wd-form-item>
              <wd-form-item v-if="showBitIndex" title="位索引" title-width="200rpx" prop="bitIndex">
                <wd-input-number v-model="pointFormData.bitIndex" :min="0" :max="15" :precision="0" allow-null placeholder="留空表示整个寄存器非 0 即 true" />
                <view class="mt-8rpx text-22rpx text-[#999]">
                  0 为最低位；位点位忽略缩放因子和字节序
                </view>
              </wd-form-item>
              <yd-form-picker
                v-model="pointFormData.rawDataType"
                label="原始数据类型" label-width="200rpx" prop="rawDataType"
                :columns="rawDataTypeColumns" placeholder="请选择数据类型"
                @confirm="handleRawDataTypeConfirm"
              />
              <yd-form-picker
                v-model="pointFormData.byteOrder"
                label="字节序" label-width="200rpx" prop="byteOrder"
                :columns="byteOrderColumns" placeholder="请选择字节序"
              />
              <wd-form-item title="缩放因子" title-width="200rpx" prop="scale">
                <wd-input-number v-model="pointFormData.scale" :precision="6" :step="0.1" />
              </wd-form-item>
              <wd-form-item title="轮询间隔(ms)" title-width="200rpx" prop="pollInterval">
                <wd-input-number v-model="pointFormData.pollInterval" :min="100" :step="1000" />
              </wd-form-item>
              <wd-form-item title="状态" title-width="200rpx" center prop="status">
                <wd-radio-group v-model="pointFormData.status" type="button">
                  <wd-radio v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)" :key="dict.value" :value="dict.value">
                    {{ dict.label }}
                  </wd-radio>
                </wd-radio-group>
              </wd-form-item>
            </wd-cell-group>
          </wd-form>
        </scroll-view>
        <view class="p-24rpx">
          <wd-button type="primary" block :loading="pointLoading" @click="handlePointSubmit">
            保存
          </wd-button>
        </view>
      </view>
    </wd-popup>
  </view>
</template>
