<!-- Banner 新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { BannerSaveReqVO } from '@/api/mall/promotion/banner'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createBanner, getBanner, updateBanner } from '@/api/mall/promotion/banner'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'} Banner`)
const formLoading = ref(false)
const formData = ref<Partial<BannerSaveReqVO>>({
  id: undefined,
  title: '',
  picUrl: '',
  url: '',
  position: 1,
  sort: 0,
  status: CommonStatusEnum.ENABLE,
  memo: '',
})
const formSchema = createFormSchema({
  title: [{ required: true, message: '标题不能为空' }],
  picUrl: [{ required: true, message: '图片不能为空' }],
  url: [{ required: true, message: '跳转地址不能为空' }],
  position: [{ required: true, message: '位置不能为空' }],
  sort: [{ required: true, message: '排序不能为空' }],
  status: [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/banner/index')
}

/** 加载 Banner 详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getBanner(id)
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
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = { ...formData.value } as BannerSaveReqVO
    if (formData.value.id) {
      await updateBanner(data as BannerSaveReqVO)
      toast.success('修改成功')
    } else {
      await createBanner(data as BannerSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-banner:reload')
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
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="标题" title-width="200rpx" prop="title">
            <wd-input v-model="formData.title" clearable placeholder="请输入标题" />
          </wd-form-item>
          <wd-form-item title="图片" title-width="200rpx" prop="picUrl">
            <yd-upload-img v-model="formData.picUrl" />
          </wd-form-item>
          <wd-form-item title="跳转地址" title-width="200rpx" prop="url">
            <wd-input v-model="formData.url" clearable placeholder="请输入跳转地址" />
          </wd-form-item>
          <yd-form-picker
            v-model="formData.position"
            label="位置"
            label-width="200rpx"
            prop="position"
            :dict-type="DICT_TYPE.PROMOTION_BANNER_POSITION"
            placeholder="请选择位置"
          />
          <wd-form-item title="排序" title-width="200rpx" prop="sort" center>
            <wd-input-number v-model="formData.sort" :min="0" />
          </wd-form-item>
          <wd-form-item title="状态" title-width="200rpx" prop="status" center>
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
          <wd-form-item title="描述" title-width="200rpx" prop="memo">
            <wd-textarea v-model="formData.memo" clearable :maxlength="500" placeholder="请输入描述" />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button
        type="primary"
        block
        :loading="formLoading"
        @click="handleSubmit"
      >
        保存
      </wd-button>
    </view>
  </view>
</template>
