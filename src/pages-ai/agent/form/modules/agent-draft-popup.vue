<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiAgentDraftRespVO } from '@/api/ai/agent'
import type { AiModelRespVO } from '@/api/ai/model/model'

import { ref } from 'vue'

import { generateAgentDraft } from '@/api/ai/agent'
import { getSimpleModelList } from '@/api/ai/model/model'
import ModelFormPicker from '@/pages-ai/model/model/components/model-form-picker.vue'
import { AiModelTypeEnum } from '@/utils/constants'
import { createFormSchema } from '@/utils/wot'

const emit = defineEmits<{
  success: [draft: AiAgentDraftRespVO]
}>()

const visible = ref(false)
const formLoading = ref(false)
const formData = ref({
  description: '',
  modelId: undefined as number | undefined, // 生成模型：重新打开时保留上次的选择
})
const formSchema = createFormSchema({
  description: [
    { required: true, message: '描述不能为空' },
    { validator: value => !!String(value || '').trim() || '描述不能为空' },
  ],
})
const formRef = ref<FormInstance>()
const modelList = ref<AiModelRespVO[]>([]) // 对话模型列表

/** 打开弹窗 */
async function open() {
  // 换用新表单对象，上一轮晚到的结果不再回填
  formData.value = {
    description: '',
    modelId: formData.value.modelId,
  }
  formLoading.value = false
  visible.value = true
  if (!modelList.value.length) {
    modelList.value = await getSimpleModelList(AiModelTypeEnum.CHAT)
  }
  // 默认选中第一个对话模型
  if (!formData.value.modelId && modelList.value.length) {
    formData.value.modelId = modelList.value[0].id
  }
}

/** 生成草稿：整份返回后一次交出；失败由请求层提示，描述保持不变，可直接重试 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  const data = formData.value
  formLoading.value = true
  try {
    // 提交请求
    const draft = await generateAgentDraft({
      description: data.description.trim(),
      modelId: data.modelId,
    })
    // 生成期间已关闭或重新打开弹窗：放弃本次草稿，不回填表单
    if (!visible.value || formData.value !== data) {
      return
    }
    visible.value = false
    emit('success', draft)
  } finally {
    if (formData.value === data) {
      formLoading.value = false
    }
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <!-- 智能创建：根据描述生成草稿，成功后回填编排台 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    custom-style="border-radius: 32rpx 32rpx 0 0;"
  >
    <view class="px-24rpx pb-28rpx pt-24rpx">
      <view class="mb-20rpx flex items-center justify-between">
        <text class="text-32rpx text-[#222] font-semibold">智能创建</text>
        <wd-icon name="close" size="36rpx" color="#999" @click="visible = false" />
      </view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="描述" title-width="170rpx" prop="description">
            <wd-textarea
              v-model="formData.description"
              :maxlength="500"
              show-word-limit
              :disabled="formLoading"
              placeholder="描述这个 Agent 的用途、风格和擅长的领域（1–500 字）"
            />
          </wd-form-item>
          <ModelFormPicker
            v-model="formData.modelId"
            label="生成模型"
            label-width="170rpx"
            prop="modelId"
            :options="modelList"
            filterable
            :disabled="formLoading"
            placeholder="默认对话模型"
          />
        </wd-cell-group>
      </wd-form>
      <view class="mt-16rpx text-24rpx text-[#999] leading-36rpx">
        只生成名称、描述、欢迎语、预设问题和系统指令；生成后在编排台中检查，点击「保存」才会保存。
      </view>
      <view class="mt-24rpx">
        <wd-button block type="primary" :loading="formLoading" @click="handleSubmit">
          生成草稿
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>
