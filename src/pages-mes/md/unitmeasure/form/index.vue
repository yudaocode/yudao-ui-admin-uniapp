<!-- 计量单位新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesMdUnitMeasureRespVO, MesMdUnitMeasureSaveReqVO } from '@/api/mes/md/unit-measure'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  createUnitMeasure,
  getSimpleUnitMeasureList,
  getUnitMeasure,
  updateUnitMeasure,
} from '@/api/mes/md/unit-measure'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum } from '@/utils/constants'
import { toFiniteNumber } from '@/utils/number'
import { parseId } from '@/utils/id'
import { buildStatusOptions } from '@/utils/format'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}计量单位`)
const formLoading = ref(false)
const formData = ref<Partial<MesMdUnitMeasureSaveReqVO>>({
  id: undefined,
  code: '',
  name: '',
  primaryFlag: true,
  primaryId: undefined,
  changeRate: undefined,
  status: CommonStatusEnum.ENABLE,
  remark: '',
})
const formRef = ref<FormInstance>()
const unitMeasureList = ref<MesMdUnitMeasureRespVO[]>([])
const primaryUnitOptions = computed(() => buildStatusOptions(
  unitMeasureList.value.filter(item => item.primaryFlag && item.id !== parseId(props.id)),
))
const formSchema = createFormSchema(() => ({
  code: [{ required: true, message: '单位编码不能为空' }],
  name: [{ required: true, message: '单位名称不能为空' }],
  primaryFlag: [{ required: true, message: '是否主单位不能为空' }],
  primaryId: [{ required: () => !formData.value.primaryFlag, message: '主单位不能为空' }],
  changeRate: [
    { required: () => !formData.value.primaryFlag, message: '换算比例不能为空' },
    { validator: value => formData.value.primaryFlag || Number(value) > 0 || '换算比例必须大于 0' },
  ],
  status: [{ required: true, message: '状态不能为空' }],
}))

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/md/unitmeasure/index')
}

/** 加载计量单位选项 */
async function loadUnitMeasureList() {
  unitMeasureList.value = await getSimpleUnitMeasureList()
}

/** 加载计量单位详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getUnitMeasure(id)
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
  if (props.id != null && !formData.value?.id) {
    return
  }
  // 校验表单
  if (!formRef.value) {
    return
  }
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  // 主单位不需要主单位编号和换算比例
  const data: Partial<MesMdUnitMeasureSaveReqVO> = {
    ...formData.value,
    primaryId: formData.value.primaryFlag ? undefined : formData.value.primaryId,
    changeRate: formData.value.primaryFlag ? undefined : formData.value.changeRate,
  }
  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateUnitMeasure(data as MesMdUnitMeasureSaveReqVO)
      toast.success('修改成功')
    } else {
      await createUnitMeasure(data as MesMdUnitMeasureSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mes:md:unitmeasure:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await Promise.all([
    loadUnitMeasureList(),
    getDetail(),
  ])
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

    <!-- 表单 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="单位编码" title-width="220rpx" prop="code">
            <wd-input v-model="formData.code" placeholder="请输入单位编码" clearable />
          </wd-form-item>
          <wd-form-item title="单位名称" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入单位名称" clearable />
          </wd-form-item>
          <wd-form-item title="主单位" title-width="220rpx" prop="primaryFlag" center>
            <wd-switch v-model="formData.primaryFlag" />
          </wd-form-item>
          <template v-if="!formData.primaryFlag">
            <yd-form-picker
              v-model="formData.primaryId"
              label="所属主单位"
              label-width="220rpx"
              prop="primaryId"
              :columns="primaryUnitOptions"
              label-key="name"
              value-key="id"
              placeholder="请选择主单位"
            />
            <wd-form-item title="换算比例" title-width="220rpx" prop="changeRate" center>
              <wd-input-number
                :model-value="formData.changeRate ?? ''"
                allow-null
                :min="0.0001"
                :precision="4"
                @update:model-value="value => formData.changeRate = toFiniteNumber(value)"
              />
            </wd-form-item>
          </template>
          <wd-form-item title="状态" title-width="220rpx" prop="status" center>
            <wd-switch
              v-model="formData.status"
              :active-value="CommonStatusEnum.ENABLE"
              :inactive-value="CommonStatusEnum.DISABLE"
            />
          </wd-form-item>
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea
              v-model="formData.remark"
              placeholder="请输入备注"
              :maxlength="200"
              show-word-limit
              clearable
            />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>

      <!-- 底部留白：避免内容被固定操作栏遮挡 -->
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
          保存
        </wd-button>
      </view>
    </view>
  </view>
</template>
