<!-- 固件新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { IotOtaFirmwareCreateReqVO, IotOtaFirmwareRespVO } from '@/api/iot/ota/firmware'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createOtaFirmware, getOtaFirmware, updateOtaFirmware } from '@/api/iot/ota/firmware'
import { delay, navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'
import ProductFormPicker from '@/pages-iot/product/product/components/product-form-picker.vue'

/** 固件表单模型：新增时尚未选择产品，编辑时回显产品名称 */
type OtaFirmwareFormData = Omit<IotOtaFirmwareCreateReqVO, 'productId'> & Partial<Pick<IotOtaFirmwareRespVO, 'id' | 'productId' | 'productName'>>

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}固件`)
const formLoading = ref(false)
const formData = ref<OtaFirmwareFormData>({
  id: undefined,
  name: '',
  description: '',
  productId: undefined,
  version: '',
  fileUrl: '',
})
const formSchema = createFormSchema({
  name: [{ required: true, message: '固件名称不能为空' }],
  productId: [{ required: () => !props.id, message: '所属产品不能为空' }],
  version: [{ required: () => !props.id, message: '版本号不能为空' }],
  fileUrl: [{ required: () => !props.id, message: '固件文件不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-iot/ota/firmware/index')
}

/** 加载固件详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getOtaFirmware(id)
    if (!data) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    formData.value = data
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
    if (formData.value.id) {
      await updateOtaFirmware({
        id: formData.value.id,
        name: formData.value.name,
        description: formData.value.description,
      })
      toast.success('修改成功')
    } else {
      await createOtaFirmware({
        name: formData.value.name,
        description: formData.value.description,
        productId: formData.value.productId as number, // 表单校验已保证新增时所属产品必选
        version: formData.value.version,
        fileUrl: formData.value.fileUrl,
      })
      toast.success('新增成功')
    }
    uni.$emit('iot:ota-firmware:reload')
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
          <wd-form-item title="固件名称" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入固件名称" clearable />
          </wd-form-item>
          <wd-form-item title="固件描述" title-width="220rpx" prop="description">
            <wd-textarea v-model="formData.description" placeholder="请输入固件描述" :maxlength="500" show-word-limit />
          </wd-form-item>
          <ProductFormPicker v-if="!props.id" v-model="formData.productId" label="所属产品" label-width="220rpx" prop="productId" />
          <wd-cell v-else title="所属产品" :value="formData.productName || formData.productId" />
          <wd-form-item v-if="!props.id" title="版本号" title-width="220rpx" prop="version">
            <wd-input v-model="formData.version" placeholder="请输入版本号" clearable />
          </wd-form-item>
          <wd-cell v-else title="版本号" :value="formData.version" />
          <wd-form-item v-if="!props.id" title="固件文件" title-width="220rpx" prop="fileUrl">
            <yd-upload-file
              v-model="formData.fileUrl"
              directory="iot/ota"
              :max-size="50"
              :accept="['bin', 'zip', 'pdf']"
            />
          </wd-form-item>
          <wd-cell v-else title="固件文件" :value="formData.fileUrl" />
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
