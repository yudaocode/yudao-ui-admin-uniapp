<!-- 工艺路线新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesProRouteRespVO, MesProRouteSaveReqVO } from '@/api/mes/pro/route'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createRoute, getRoute, updateRoute } from '@/api/mes/pro/route'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, MesAutoCodeRuleCode } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

import RouteProcessList from '../components/route-process-list.vue'
import RouteProductList from '../components/route-product-list.vue'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}工艺路线`)
const formLoading = ref(false)
const codeLoading = ref(false)
const formData = ref<Partial<MesProRouteSaveReqVO & Pick<MesProRouteRespVO, 'status'>>>({
  code: '',
  name: '',
  description: '',
  remark: '',
})
const isDisabled = computed(() => formData.value.status === CommonStatusEnum.DISABLE)
const formSchema = createFormSchema({
  code: [{ required: true, message: '工艺路线编码不能为空' }],
  name: [{ required: true, message: '工艺路线名称不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/pro/route/index')
}

/** 加载工艺路线详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getRoute(id)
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

/** 生成工艺路线编码 */
async function handleGenerateCode() {
  if (codeLoading.value) {
    return
  }
  codeLoading.value = true
  try {
    formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.PRO_ROUTE_CODE)
    toast.success('生成成功')
  } finally {
    codeLoading.value = false
  }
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
      await updateRoute(formData.value as MesProRouteSaveReqVO)
      toast.success('修改成功')
    } else {
      const id = await createRoute(formData.value as MesProRouteSaveReqVO)
      toast.success('新增成功')
      uni.$emit('mes:pro:route:reload')
      // 新增后进入编辑页，继续维护工序和产品
      uni.redirectTo({ url: `/pages-mes/pro/route/form/index?id=${id}` })
      return
    }
    uni.$emit('mes:pro:route:reload')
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
          <wd-form-item title="路线编码" title-width="220rpx" prop="code">
            <wd-input v-model="formData.code" placeholder="请输入或点击生成" clearable>
              <template #suffix>
                <wd-button size="small" type="primary" variant="plain" :loading="codeLoading" @click="handleGenerateCode">
                  生成
                </wd-button>
              </template>
            </wd-input>
          </wd-form-item>
          <wd-form-item title="路线名称" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入路线名称" clearable />
          </wd-form-item>
          <wd-form-item title="路线说明" title-width="220rpx" prop="description">
            <wd-textarea v-model="formData.description" placeholder="请输入工艺路线说明" :maxlength="500" show-word-limit clearable />
          </wd-form-item>
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="200" show-word-limit clearable />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
      <RouteProcessList
        v-if="formData.id"
        :route-id="formData.id"
        :editable="isDisabled"
      />
      <RouteProductList
        v-if="formData.id"
        :route-id="formData.id"
        :editable="isDisabled"
      />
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
