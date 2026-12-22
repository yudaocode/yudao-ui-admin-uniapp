<!-- 转发到设备的配置表单 -->
<script lang="ts" setup>
import type { IotDeviceRespVO } from '@/api/iot/device/device'
import type { IotProductRespVO } from '@/api/iot/product/product'
import type { IotDataSinkDeviceConfig } from '@/api/iot/rule/data/sink'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleDeviceList } from '@/api/iot/device/device'
import { getSimpleProductList } from '@/api/iot/product/product'
import { getDictLabel } from '@/hooks/useDict'
import DeviceFormPicker from '@/pages-iot/device/device/components/device-form-picker.vue'
import ProductFormPicker from '@/pages-iot/product/product/components/product-form-picker.vue'
import { getDeviceReceiveAddress, getDeviceReceiveAddressLabel } from '@/pages-iot/utils'
import { DeviceTypeEnum, DICT_TYPE, IotDataSinkDeviceProtocolTips } from '@/utils/constants'

import ConfigTip from './config-tip.vue'

const config = defineModel<IotDataSinkDeviceConfig>({ required: true })

const toast = useToast()
const productList = ref<IotProductRespVO[]>([])
const deviceList = ref<IotDeviceRespVO[]>([])

const productOptions = computed(() => productList.value.map(item => ({
  ...item,
  name: `${item.name}（${getDictLabel(DICT_TYPE.IOT_PROTOCOL_TYPE, item.protocolType) || item.protocolType}）`,
}))) // 产品名称后展示接入协议
const deviceOptions = computed(() => deviceList.value.filter(item => item.productId === config.value.productId))
const selectedProduct = computed(() => productList.value.find(item => item.id === config.value.productId))
const selectedDevice = computed(() => deviceOptions.value.find(item => item.id === config.value.deviceId))
const protocolTip = computed(() => IotDataSinkDeviceProtocolTips[selectedProduct.value?.protocolType || ''])
const receiveAddress = computed(() => getDeviceReceiveAddress(selectedProduct.value, selectedDevice.value?.deviceName))
const showDeviceTip = computed(() => !!protocolTip.value && !receiveAddress.value) // 没有接收地址时，说明放在目标设备框内

/** 处理目标产品切换 */
function handleProductChange(productId?: number) {
  if (productId === config.value.productId) {
    return
  }
  config.value.productId = productId
  // 清空目标设备
  config.value.deviceId = undefined
}

/** 复制接收地址 */
function handleCopy() {
  uni.setClipboardData({
    data: receiveAddress.value,
    success: () => toast.success('复制成功'),
  })
}

/** 初始化 */
onMounted(async () => {
  const [products, devices] = await Promise.all([getSimpleProductList(), getSimpleDeviceList()])
  // 只保留支持转发的协议；网关子设备没有自己的连接，不能作为目标
  productList.value = products.filter(item => item.protocolType in IotDataSinkDeviceProtocolTips
    && item.deviceType !== DeviceTypeEnum.GATEWAY_SUB)
  deviceList.value = devices
})
</script>

<template>
  <ProductFormPicker
    :model-value="config.productId"
    label="目标产品"
    placeholder="请选择目标产品"
    :columns="productOptions"
    @update:model-value="handleProductChange"
  />
  <DeviceFormPicker
    v-model="config.deviceId"
    label="目标设备"
    placeholder="请选择目标设备"
    :columns="deviceOptions"
  >
    <template v-if="showDeviceTip" #suffix>
      <ConfigTip :content="protocolTip" />
    </template>
  </DeviceFormPicker>
  <wd-form-item v-if="receiveAddress" :title="getDeviceReceiveAddressLabel(selectedProduct?.protocolType)" title-width="200rpx" center>
    <view class="flex items-center gap-12rpx">
      <text class="min-w-0 flex-1 break-all">{{ receiveAddress }}</text>
      <ConfigTip :content="protocolTip" />
      <wd-button size="small" variant="plain" @click="handleCopy">
        复制
      </wd-button>
    </view>
  </wd-form-item>
</template>
