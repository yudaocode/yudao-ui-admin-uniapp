<!-- 摘要新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { FmsDigestSaveReqVO } from '@/api/fms/config/digest'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  createDigest,
  getDigestList,
  updateDigest,
} from '@/api/fms/config/digest'
import { useFmsStore } from '@/store/fms'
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
const fmsStore = useFmsStore()
const title = computed(() => `${props.id ? '编辑' : '新增'}摘要`)
const formLoading = ref(false)
const formData = ref<FmsDigestSaveReqVO>({
  id: undefined,
  accountSetId: 0,
  content: '',
})
const formSchema = createFormSchema({
  content: [{ required: true, message: '摘要内容不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-fms/config/digest/index')
}

/** 加载摘要详情（摘要库无 /get 接口，从账套级列表中查找） */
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
  const list = await getDigestList(accountSetId)
  const digest = list.find(item => item.id === id)
  if (!digest) {
    toast.warning('记录不存在或已删除')
    return delay(handleBack)
  }
  formData.value = digest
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
    if (formData.value.id) {
      await updateDigest(formData.value)
      toast.success('修改成功')
    } else {
      await createDigest(formData.value)
      toast.success('新增成功')
    }
    uni.$emit('fms:config:digest:reload')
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
          <wd-form-item title="摘要内容" title-width="180rpx" prop="content">
            <wd-textarea
              v-model="formData.content"
              clearable
              placeholder="请输入摘要内容"
              :maxlength="500"
              show-word-limit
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
