<!-- 仓库新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { ErpWarehouseRespVO, ErpWarehouseSaveReqVO } from '@/api/erp/stock/warehouse'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createWarehouse, getWarehouse, updateWarehouse } from '@/api/erp/stock/warehouse'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { toFiniteNumber } from '@/utils/number'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ id?: number }>()
definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}仓库`)
const formLoading = ref(false)
const formData = ref<ErpWarehouseSaveReqVO>({
  id: undefined,
  name: '',
  address: '',
  sort: 0,
  remark: '',
  principal: '',
  warehousePrice: undefined,
  truckagePrice: undefined,
  status: CommonStatusEnum.ENABLE,
})
const formRef = ref<FormInstance>()
const formSchema = createFormSchema({
  name: [{ required: true, message: '仓库名称不能为空' }],
  status: [{ required: true, message: '仓库状态不能为空' }],
  sort: [{ required: true, message: '排序不能为空' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-erp/stock/warehouse/index')
}

/** 加载仓库详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  let data: ErpWarehouseRespVO | null
  try {
    toast.loading('加载中...')
    data = await getWarehouse(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
  if (!data) {
    toast.warning('记录不存在或已删除')
    return delay(handleBack)
  }
  formData.value = data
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
      await updateWarehouse(formData.value)
      toast.success('修改成功')
    } else {
      await createWarehouse(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('erp:warehouse:reload')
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

    <!-- 表单 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="仓库名称" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入仓库名称" clearable />
          </wd-form-item>
          <wd-form-item title="仓库地址" title-width="220rpx" prop="address">
            <wd-input v-model="formData.address" placeholder="请输入仓库地址" clearable />
          </wd-form-item>
          <wd-form-item title="仓库状态" title-width="220rpx" prop="status" center>
            <wd-switch v-model="formData.status" :active-value="CommonStatusEnum.ENABLE" :inactive-value="CommonStatusEnum.DISABLE" />
          </wd-form-item>
          <wd-form-item title="仓储费" title-width="220rpx" prop="warehousePrice" center>
            <wd-input-number
              :model-value="formData.warehousePrice ?? ''"
              :min="0"
              :precision="2"
              allow-null
              @update:model-value="value => formData.warehousePrice = toFiniteNumber(value)"
            />
          </wd-form-item>
          <wd-form-item title="搬运费" title-width="220rpx" prop="truckagePrice" center>
            <wd-input-number
              :model-value="formData.truckagePrice ?? ''"
              :min="0"
              :precision="2"
              allow-null
              @update:model-value="value => formData.truckagePrice = toFiniteNumber(value)"
            />
          </wd-form-item>
          <wd-form-item title="负责人" title-width="220rpx" prop="principal">
            <wd-input v-model="formData.principal" placeholder="请输入负责人" clearable />
          </wd-form-item>
          <wd-form-item title="排序" title-width="220rpx" prop="sort" center>
            <wd-input-number v-model="formData.sort" :min="0" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="500" show-word-limit clearable />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>

      <!-- 底部留白：避免内容被固定操作栏遮挡 -->
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
