<!-- 长期记忆编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getMemory, updateMemory } from '@/api/ai1/memory'
import { delay, navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const formLoading = ref(false)
const formData = ref({
  id: 0,
  content: '',
}) // 表单数据：只提交正文，归属与归档进度由服务端维护
const formSchema = createFormSchema({
  content: [
    { required: true, message: '记忆内容不能为空' },
    { max: 2000, message: '记忆内容不能超过 2000 个字符' },
  ],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/memory/manager/index')
}

/** 加载详情 */
async function getDetail() {
  if (!props.id) return
  const id = parseId(props.id)
  if (!id) return handleBack()
  formLoading.value = true
  try {
    const data = await getMemory(id)
    // 打开前已被删除
    if (!data) {
      toast.warning('该记忆不存在或已被删除')
      delay(handleBack)
      return
    }
    formData.value = { id: data.id, content: data.content }
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function handleSubmit() {
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    await updateMemory(formData.value)
    toast.success('修改成功')
    uni.$emit('ai1:memory:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="修改长期记忆"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单区域 -->
    <wd-form ref="formRef" :model="formData" :schema="formSchema">
      <wd-cell-group border>
        <wd-form-item title="记忆内容" title-width="180rpx" prop="content">
          <wd-textarea
            v-model="formData.content"
            :maxlength="2000"
            show-word-limit
            auto-height
            placeholder="请输入记忆内容"
          />
        </wd-form-item>
      </wd-cell-group>
    </wd-form>

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
