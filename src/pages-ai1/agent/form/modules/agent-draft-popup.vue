<template>
  <!-- 智能创建：根据描述生成草稿，成功后回填新增表单 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    custom-style="border-radius: 32rpx 32rpx 0 0;"
    @close="handleClose"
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
          <yd-form-picker
            v-model="formData.modelId"
            label="生成模型"
            label-width="170rpx"
            prop="modelId"
            :columns="modelList"
            label-key="name"
            value-key="id"
            filterable
            :disabled="formLoading"
            placeholder="默认对话模型"
          />
        </wd-cell-group>
      </wd-form>
      <view class="mt-16rpx text-24rpx text-[#999] leading-36rpx">
        只生成名称、描述、欢迎语、预设问题和系统指令；生成后在新增表单中检查，点击「保存」才会保存。
      </view>
      <view class="mt-24rpx">
        <wd-button block type="primary" :loading="formLoading" @click="handleSubmit">
          生成草稿
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiAgentDraftRespVO } from '@/api/ai1/agent'
import type { AiModelRespVO } from '@/api/ai1/model/model'
import { ref } from 'vue'
import { generateAgentDraft } from '@/api/ai1/agent'
import { getSimpleModelList } from '@/api/ai1/model/model'
import { AiModelTypeEnum } from '@/utils/constants'
import { createFormSchema } from '@/utils/wot'

const emit = defineEmits<{
  success: [draft: AiAgentDraftRespVO]
}>()

const visible = ref(false) // 弹窗显示状态
const formLoading = ref(false) // 生成草稿状态
const formData = ref({
  description: '',
  modelId: undefined as number | undefined, // 生成模型：重新打开时保留上次的选择
}) // 表单数据
const formSchema = createFormSchema({
  description: [
    { required: true, message: '描述不能为空' },
    { validator: value => !!String(value || '').trim() || '描述不能为空' },
  ],
})
const formRef = ref<FormInstance>() // 表单组件引用
const modelList = ref<AiModelRespVO[]>([]) // 对话模型列表
let requestSeq = 0 // 请求序号：关闭或重新打开后丢弃旧结果

/** 打开弹窗 */
async function open() {
  requestSeq++
  formLoading.value = false
  formData.value.description = ''
  visible.value = true
  if (!modelList.value.length) {
    modelList.value = await getSimpleModelList(AiModelTypeEnum.CHAT)
  }
  // 默认选中第一个对话模型（与服务端默认对话模型一致）
  if (!formData.value.modelId && modelList.value.length) {
    formData.value.modelId = modelList.value[0].id
  }
}

/** 关闭弹窗：丢弃进行中的请求结果 */
function handleClose() {
  requestSeq++
  formLoading.value = false
}

/** 生成草稿：整份返回后一次交出；失败由请求层提示，描述保持不变，可直接重试 */
async function handleSubmit() {
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  const current = ++requestSeq
  formLoading.value = true
  try {
    const draft = await generateAgentDraft({
      description: formData.value.description.trim(),
      modelId: formData.value.modelId,
    })
    if (current !== requestSeq) {
      return
    }
    visible.value = false
    emit('success', draft)
  } finally {
    if (current === requestSeq) {
      formLoading.value = false
    }
  }
}

defineExpose({ open })
</script>
