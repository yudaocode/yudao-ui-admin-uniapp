<script lang="ts" setup>
import type { AiModelRespVO } from '@/api/ai1/model/model'
import type { AiMindMapGenerateReqVO } from '@/api/ai1/mindmap'

import { onMounted, reactive, ref } from 'vue'

import { getSimpleModelList } from '@/api/ai1/model/model'
import ModelFormPicker from '@/pages-ai1/model/model/components/model-form-picker.vue'
import { AiModelTypeEnum, MindMapContentExample } from '@/utils/constants'

defineProps<{
  generating: boolean // 是否正在生成
}>()

const emit = defineEmits<{
  submit: [data: AiMindMapGenerateReqVO] // AI 生成
  directGenerate: [content: string] // 直接渲染已有 Markdown
}>()

const activeTab = ref<'ai' | 'markdown'>('ai') // 当前创作方式
const models = ref<AiModelRespVO[]>([]) // 可用的对话模型
const formData = reactive({
  modelId: undefined as number | undefined,
  prompt: '',
}) // AI 生成表单
const promptError = ref('') // 需求输入框下方的错误
const markdown = ref(MindMapContentExample) // 已有 Markdown：首次进入为内置示例，只在当前页面内存

/** 加载对话模型：未选择时选中第一个（列表与系统默认模型同排序，首个即系统默认） */
async function getModelList() {
  models.value = await getSimpleModelList(AiModelTypeEnum.CHAT)
  formData.modelId ??= models.value[0]?.id
}

/** AI 生成：判空，不截断 */
function handleSubmit() {
  if (!formData.modelId) {
    return
  }
  if (!formData.prompt.trim()) {
    promptError.value = '请输入你的需求'
    return
  }
  promptError.value = ''
  emit('submit', { prompt: formData.prompt, modelId: formData.modelId })
}

/** 设置“已有 Markdown”：AI 生成成功时回填 */
function setMarkdown(content: string) {
  markdown.value = content
}

/** 初始化 */
onMounted(() => {
  getModelList()
})

defineExpose({ setMarkdown })
</script>

<template>
  <!-- 思维导图创作中心：AI 生成、已有 Markdown -->
  <view class="overflow-hidden rounded-16rpx bg-white shadow-sm">
    <view class="px-24rpx pt-24rpx">
      <view class="text-30rpx text-[#222] font-semibold">
        思维导图创作中心
      </view>
      <view class="mt-6rpx text-22rpx text-[#999]">
        选择模型让 AI 生成导图，或粘贴已有 Markdown 直接渲染
      </view>
    </view>
    <wd-tabs v-model="activeTab" shrink>
      <wd-tab title="AI 生成" name="ai" />
      <wd-tab title="已有 Markdown" name="markdown" />
    </wd-tabs>

    <!-- AI 生成 -->
    <view v-show="activeTab === 'ai'">
      <wd-form ref="formRef" :model="formData">
        <wd-cell-group border>
          <ModelFormPicker
            v-model="formData.modelId"
            :options="models"
            label="模型"
            label-width="160rpx"
            placeholder="请选择对话模型"
            :disabled="generating"
          />
        </wd-cell-group>
      </wd-form>
      <view class="px-24rpx pb-24rpx">
        <view class="mb-12rpx mt-20rpx text-26rpx text-[#666]">
          <text class="mr-4rpx text-[#f5222d]">*</text>您的需求
        </view>
        <wd-textarea
          v-model="formData.prompt"
          placeholder="输入主题，或粘贴文章、会议纪要等长文，让 AI 帮你整理成思维导图"
          :maxlength="-1"
          custom-class="rounded-12rpx bg-[#f7f8fa]"
          @input="promptError = ''"
        />
        <view class="mt-6rpx flex justify-between text-22rpx">
          <text class="text-[#f5222d]">{{ promptError }}</text>
          <text class="text-[#999]">{{ formData.prompt.length }} 字</text>
        </view>
        <wd-button
          class="mt-20rpx"
          block
          type="primary"
          :loading="generating"
          :disabled="!formData.modelId"
          @click="handleSubmit"
        >
          智能生成思维导图
        </wd-button>
      </view>
    </view>

    <!-- 已有 Markdown -->
    <view v-show="activeTab === 'markdown'" class="px-24rpx pb-24rpx">
      <view class="mb-12rpx mt-20rpx text-26rpx text-[#666]">
        Markdown 内容
      </view>
      <wd-textarea
        v-model="markdown"
        placeholder="请输入 Markdown 内容"
        :maxlength="-1"
        custom-class="rounded-12rpx bg-[#f7f8fa]"
        custom-style="--wot-textarea-inner-min-height: 360rpx;"
      />
      <view class="mt-6rpx text-right text-22rpx text-[#999]">
        {{ markdown.length }} 字
      </view>
      <wd-button class="mt-20rpx" block type="primary" :disabled="generating" @click="emit('directGenerate', markdown)">
        直接生成
      </wd-button>
      <view class="mt-12rpx text-22rpx text-[#999]">
        只在本页面渲染，不调用模型、不保存记录
      </view>
    </view>
  </view>
</template>
