<!-- 辅助核算项目新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { FmsAuxiliaryItemSaveReqVO } from '@/api/fms/config/auxiliary/item'
import type { FmsAuxiliaryTypeRespVO } from '@/api/fms/config/auxiliary/type'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  createAuxiliaryItem,
  getAuxiliaryItem,
  updateAuxiliaryItem,
} from '@/api/fms/config/auxiliary/item'
import { getAuxiliaryTypeList } from '@/api/fms/config/auxiliary/type'
import { FMS_AUXILIARY_TYPE } from '@/utils/constants'
import { useFmsStore } from '@/store/fms'
import { delay, navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: number | any
  auxiliaryTypeId?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const fmsStore = useFmsStore()
const auxiliaryType = ref<FmsAuxiliaryTypeRespVO>()
const isInventory = computed(() => auxiliaryType.value?.type === FMS_AUXILIARY_TYPE.INVENTORY)
const title = computed(() => props.id ? '编辑项目' : `新增${auxiliaryType.value?.name || '项目'}`)
const formLoading = ref(false)
const formData = ref<FmsAuxiliaryItemSaveReqVO>({
  id: undefined,
  accountSetId: 0,
  auxiliaryTypeId: 0,
  code: '',
  name: '',
})
const formSchema = createFormSchema({
  code: [{ required: true, message: '编码不能为空' }],
  name: [{ required: true, message: '名称不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus(`/pages-fms/config/auxiliary/item/index?auxiliaryTypeId=${props.auxiliaryTypeId}`)
}

/** 加载当前类别信息（辅助核算类别无 /get 接口，从账套级列表中查找） */
async function loadAuxiliaryType() {
  const accountSetId = fmsStore.accountSet?.id
  if (!accountSetId || !props.auxiliaryTypeId) {
    return
  }
  const typeList = await getAuxiliaryTypeList(accountSetId)
  auxiliaryType.value = typeList.find(item => item.id === parseId(props.auxiliaryTypeId))
}

/** 加载项目详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  const accountSetId = fmsStore.accountSet?.id
  if (!accountSetId) {
    toast.warning('账套不存在或不可用')
    return delay(handleBack)
  }
  formData.value = await getAuxiliaryItem(accountSetId, id)
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }

  formLoading.value = true
  try {
    // 非存货类别不提交规格、单位
    if (!isInventory.value) {
      formData.value.specification = undefined
      formData.value.unit = undefined
    }
    if (formData.value.id) {
      await updateAuxiliaryItem(formData.value)
      toast.success('修改成功')
    } else {
      await createAuxiliaryItem(formData.value)
      toast.success('新增成功')
    }
    uni.$emit('fms:config:auxiliary:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  try {
    await fmsStore.loadAccountSetList()
    formData.value.accountSetId = fmsStore.accountSet?.id || 0
    formData.value.auxiliaryTypeId = parseId(props.auxiliaryTypeId) || 0
    await loadAuxiliaryType()
    await getDetail()
  } catch (error) {
    if (props.id != null) {
      handleBack()
    }
    throw error
  }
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

    <!-- 表单区域 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="项目编码" title-width="180rpx" prop="code">
            <wd-input
              v-model="formData.code"
              clearable
              placeholder="请输入编码"
              :maxlength="64"
            />
          </wd-form-item>
          <wd-form-item title="项目名称" title-width="180rpx" prop="name">
            <wd-input
              v-model="formData.name"
              clearable
              placeholder="请输入名称"
              :maxlength="255"
            />
          </wd-form-item>
          <template v-if="isInventory">
            <wd-form-item title="规格" title-width="180rpx" prop="specification">
              <wd-input
                v-model="formData.specification"
                clearable
                placeholder="请输入规格"
                :maxlength="255"
              />
            </wd-form-item>
            <wd-form-item title="单位" title-width="180rpx" prop="unit">
              <wd-input
                v-model="formData.unit"
                clearable
                placeholder="请输入单位"
                :maxlength="255"
              />
            </wd-form-item>
          </template>
          <wd-form-item title="备注" title-width="180rpx" prop="remark">
            <wd-textarea
              v-model="formData.remark"
              clearable
              placeholder="请输入备注"
              :maxlength="500"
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
