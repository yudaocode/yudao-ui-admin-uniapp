<!-- 设备新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { IotDeviceRespVO, IotDeviceSaveReqVO } from '@/api/iot/device/device'
import type { IotProductRespVO } from '@/api/iot/product/product'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createDevice, getDevice, updateDevice } from '@/api/iot/device/device'
import DeviceGroupFormPicker from '@/pages-iot/device/group/components/device-group-form-picker.vue'
import ProductFormPicker from '@/pages-iot/product/product/components/product-form-picker.vue'
import { delay, navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'
import { toFiniteNumber } from '@/utils/number'
import { isEmptyValue } from '@/utils/is'
import { createFormSchema } from '@/utils/wot'

type DeviceFormData = Omit<IotDeviceSaveReqVO, 'longitude' | 'latitude'> & Pick<IotDeviceRespVO, 'deviceType'> & {
  longitude?: number | string
  latitude?: number | string
}

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}设备`)
const formLoading = ref(false)
const formData = ref<DeviceFormData>({
  id: undefined,
  productId: undefined,
  deviceName: '',
  nickname: '',
  picUrl: '',
  deviceType: undefined,
  serialNumber: '',
  longitude: '',
  latitude: '',
  config: '',
  groupIds: [],
})
const formSchema = createFormSchema({
  productId: [{ required: true, message: '所属产品不能为空' }],
  deviceName: [
    { required: true, message: 'DeviceName 不能为空' },
    { pattern: /^[\w.\-:@]{4,32}$/, message: 'DeviceName 长度 4~32，支持字母、数字和 _-.:@' },
  ],
  nickname: [
    {
      validator: (value) => {
        const length = String(value).replace(/[\u4E00-\u9FA5\u3040-\u30FF]/g, 'aa').length
        return length >= 4 && length <= 64
      },
      message: '备注名称长度限制为 4~64 个字符，中文及日文算 2 个字符',
    },
    { pattern: /^[\u4E00-\u9FA5\u3040-\u30FF\w]+$/, message: '备注名称只能包含中文、英文字母、日文、数字和下划线（_）' },
  ],
  serialNumber: [{ pattern: /^[\w-]+$/, message: '序列号只能包含字母、数字、中划线和下划线' }],
  longitude: [{ validator: validateLongitude, message: '经度需在 -180 ~ 180 之间' }],
  latitude: [{ validator: validateLatitude, message: '纬度需在 -90 ~ 90 之间' }],
})
const formRef = ref<FormInstance>()
const longitudeModel = computed({
  get: () => formData.value.longitude ?? '',
  set: value => formData.value.longitude = value ?? '',
})
const latitudeModel = computed({
  get: () => formData.value.latitude ?? '',
  set: value => formData.value.latitude = value ?? '',
})

/** 选择产品 */
function handleProductChange(products: IotProductRespVO[]) {
  const product = products[0]
  if (product?.deviceType !== undefined) {
    formData.value.deviceType = product.deviceType
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-iot/device/device/index')
}

/** 校验经度 */
function validateLongitude(value: unknown, model: Record<string, any>) {
  if (!isEmptyValue(value)) {
    const longitude = Number(value)
    if (Number.isNaN(longitude) || longitude < -180 || longitude > 180) {
      return false
    }
    if (isEmptyValue(model.latitude)) {
      return '请同时填写纬度'
    }
  }
  return true
}

/** 校验纬度 */
function validateLatitude(value: unknown, model: Record<string, any>) {
  if (!isEmptyValue(value)) {
    const latitude = Number(value)
    if (Number.isNaN(latitude) || latitude < -90 || latitude > 90) {
      return false
    }
    if (isEmptyValue(model.longitude)) {
      return '请同时填写经度'
    }
  }
  return true
}

/** 表单详情数据 */
function normalizeFormData(data: IotDeviceRespVO): DeviceFormData {
  return {
    ...data,
    picUrl: data.picUrl || '',
    longitude: data.longitude ?? '',
    latitude: data.latitude ?? '',
    groupIds: data.groupIds || [],
  }
}

/** 加载设备详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getDevice(id)
    if (!data) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    formData.value = normalizeFormData(data)
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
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
    const data: IotDeviceSaveReqVO = {
      ...formData.value,
      longitude: toFiniteNumber(formData.value.longitude),
      latitude: toFiniteNumber(formData.value.latitude),
    }
    if (formData.value.id) {
      await updateDevice(data)
      toast.success('修改成功')
    } else {
      await createDevice(data)
      toast.success('新增成功')
    }
    uni.$emit('iot:device:reload')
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
    <wd-navbar :title="title" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 表单区域 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <ProductFormPicker v-model="formData.productId" label="所属产品" label-width="220rpx" prop="productId" :disabled="!!props.id" @change="handleProductChange" />
          <wd-form-item title="DeviceName" title-width="220rpx" prop="deviceName">
            <wd-input v-model="formData.deviceName" placeholder="请输入 DeviceName" :disabled="!!props.id" clearable />
          </wd-form-item>
          <wd-form-item title="备注名称" title-width="220rpx" prop="nickname">
            <wd-input v-model="formData.nickname" placeholder="请输入备注名称" clearable />
          </wd-form-item>
          <wd-form-item title="设备图片" title-width="220rpx" prop="picUrl">
            <yd-upload-img v-model="formData.picUrl" directory="iot/device" />
          </wd-form-item>
          <DeviceGroupFormPicker
            v-model="formData.groupIds"
            label-width="220rpx"
          />
          <wd-form-item title="设备序列号" title-width="220rpx" prop="serialNumber">
            <wd-input v-model="formData.serialNumber" placeholder="请输入设备序列号" clearable />
          </wd-form-item>
          <wd-form-item title="经度" title-width="220rpx" prop="longitude" center>
            <wd-input-number
              v-model="longitudeModel"
              :min="-180"
              :max="180"
              :step="0.000001"
              :precision="6"
              input-width="280rpx"
              allow-null
            />
          </wd-form-item>
          <wd-form-item title="纬度" title-width="220rpx" prop="latitude" center>
            <wd-input-number
              v-model="latitudeModel"
              :min="-90"
              :max="90"
              :step="0.000001"
              :precision="6"
              input-width="280rpx"
              allow-null
            />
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
