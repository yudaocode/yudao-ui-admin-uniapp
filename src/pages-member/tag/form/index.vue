<!-- 会员标签新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MemberTagSaveReqVO } from '@/api/member/tag'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createTag, getMemberTag, updateTag } from '@/api/member/tag'
import { delay, navigateBackPlus } from '@/utils'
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
const title = computed(() => `${props.id ? '编辑' : '新增'}会员标签`)
const formLoading = ref(false)
const formData = ref<MemberTagSaveReqVO>({
  id: undefined,
  name: '',
})
const formSchema = createFormSchema({
  name: [{ required: true, message: '标签名称不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-member/tag/index')
}

/** 加载会员标签详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getMemberTag(id)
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
    if (formData.value.id) {
      await updateTag(formData.value)
      toast.success('修改成功')
    } else {
      await createTag(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('member:tag:reload')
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

    <!-- 表单区域 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="标签名称" title-width="180rpx" prop="name">
            <wd-input v-model="formData.name" clearable placeholder="请输入标签名称" />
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
