<!-- 公众号粉丝编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MpUserUpdateReqVO } from '@/api/mp/user'

import { onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getUser, updateUser } from '@/api/mp/user'
import MpTagFormPicker from '@/pages-mp/tag/components/mp-tag-form-picker.vue'
import { delay, navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'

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
const formLoading = ref(false)
const formData = ref<Partial<MpUserUpdateReqVO>>({
  id: undefined,
  nickname: '',
  remark: '',
  tagIds: [],
})
const formRef = ref<FormInstance>()
const accountId = ref<number>() // 粉丝所属公众号，标签只能从该公众号选择

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mp/user/index')
}

/** 加载公众号粉丝详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getUser(id)
    if (!data) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    accountId.value = data.accountId
    formData.value = data
    formData.value.tagIds = formData.value.tagIds || []
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 提交表单 */
async function handleSubmit() {
  if (!formData.value.id) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await updateUser({
      id: formData.value.id,
      nickname: formData.value.nickname,
      remark: formData.value.remark,
      tagIds: formData.value.tagIds,
    })
    toast.success('修改成功')
    // 通知列表刷新并返回
    uni.$emit('mp:user:reload')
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
      title="编辑公众号粉丝"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单区域 -->
    <view>
      <wd-form ref="formRef" :model="formData">
        <wd-cell-group border>
          <wd-form-item title="昵称" title-width="220rpx" prop="nickname">
            <wd-input v-model="formData.nickname" clearable placeholder="请输入昵称" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-input v-model="formData.remark" clearable placeholder="请输入备注" />
          </wd-form-item>
          <MpTagFormPicker v-model="formData.tagIds" :account-id="accountId" />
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
