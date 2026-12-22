<!-- 敏感词配置新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiSensitiveWordConfigSaveReqVO } from '@/api/ai/safety'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createSensitiveWordConfig, getSensitiveWordConfig, updateSensitiveWordConfig } from '@/api/ai/safety'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus, showRecordNotFound } from '@/utils'
import { AiSensitiveWordActionEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { isEmptyValue } from '@/utils/is'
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

const WORD_MAX_COUNT = 5000 // 敏感词的数量上限
const WORD_MAX_LENGTH = 64 // 单个敏感词的最大长度

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}敏感词配置`)
const formLoading = ref(false)
const formData = ref<Partial<AiSensitiveWordConfigSaveReqVO>>({
  name: '',
  words: [],
  action: AiSensitiveWordActionEnum.BLOCK,
  replacement: '***',
  status: CommonStatusEnum.ENABLE,
})
const formSchema = createFormSchema({
  name: [{ required: true, message: '配置名称不能为空' }],
  category: [{ required: true, message: '分类不能为空' }],
  words: [
    { required: true, message: '敏感词不能为空' },
    {
      validator: value => (value as string[]).every(word => !isEmptyValue(word) && word.length <= WORD_MAX_LENGTH)
        || `敏感词不能为空，每个不超过 ${WORD_MAX_LENGTH} 个字符`,
    },
  ],
  action: [{ required: true, message: '命中动作不能为空' }],
  replacement: [{ required: () => formData.value.action === AiSensitiveWordActionEnum.REPLACE, message: '替换文本不能为空' }],
  status: [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()
const wordInput = ref('') // 待添加的单个敏感词
const batchVisible = ref(false)
const batchText = ref('') // 批量添加：每行一个
const actionTip = computed(() => {
  switch (formData.value.action) {
    case AiSensitiveWordActionEnum.BLOCK:
      return '用户的提问命中时拒绝发送；同时通过系统指令要求模型拒答相关话题'
    case AiSensitiveWordActionEnum.REPLACE:
      return '用户的提问里命中的词替换成替换文本后再发送；同时通过系统指令要求模型回复时用替换文本代替'
    default:
      return '只记录日志，照常发送'
  }
}) // 命中动作的说明

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/safety/index')
}

/** 加载详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  const data = await getSensitiveWordConfig(id)
  if (!data) {
    showRecordNotFound()
    return handleBack() // 配置不存在
  }
  formData.value = data
}

/** 合并敏感词：去重，超出上限的部分不加入 */
function mergeWords(words: string[]) {
  const merged = Array.from(new Set([...(formData.value.words ?? []), ...words]))
  if (merged.length > WORD_MAX_COUNT) {
    toast.warning(`敏感词不能超过 ${WORD_MAX_COUNT} 个，超出的部分没有加入`)
  }
  formData.value.words = merged.slice(0, WORD_MAX_COUNT)
  formRef.value?.validate(['words'])
}

/** 添加单个敏感词 */
function handleAddWord() {
  const word = wordInput.value
  if (isEmptyValue(word)) {
    return
  }
  if (word.length > WORD_MAX_LENGTH) {
    toast.warning(`每个敏感词不超过 ${WORD_MAX_LENGTH} 个字符`)
    return
  }
  mergeWords([word])
  wordInput.value = ''
}

/** 移除敏感词 */
function handleRemoveWord(index: number) {
  formData.value.words?.splice(index, 1)
}

/** 清空敏感词 */
function handleClearWords() {
  formData.value.words = []
}

/** 打开批量添加 */
function handleOpenBatch() {
  batchText.value = ''
  batchVisible.value = true
}

/** 批量添加：每行一个敏感词，合并进已有的敏感词并去重 */
function handleConfirmBatch() {
  const words = batchText.value.split(/[\r\n]+/).filter(word => word)
  if (words.length > 0) {
    mergeWords(words)
  }
  batchVisible.value = false
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id && !formData.value.id) {
    return // 编辑时详情未加载成功，不提交
  }
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    const data = formData.value as AiSensitiveWordConfigSaveReqVO
    if (formData.value.id) {
      await updateSensitiveWordConfig(data)
      toast.success('修改成功')
    } else {
      await createSensitiveWordConfig(data)
      toast.success('新增成功')
    }
    uni.$emit('ai1:sensitive-word-config:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container pb-200rpx">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单 -->
    <wd-form ref="formRef" :model="formData" :schema="formSchema">
      <wd-cell-group border>
        <wd-form-item title="配置名称" title-width="200rpx" prop="name">
          <wd-input v-model="formData.name" :maxlength="100" show-word-limit clearable placeholder="请输入配置名称" />
        </wd-form-item>
        <yd-form-picker
          v-model="formData.category"
          label="分类"
          label-width="200rpx"
          prop="category"
          :dict-type="DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY"
          placeholder="请选择分类"
        />
        <wd-form-item title="描述" title-width="200rpx" prop="description">
          <wd-textarea v-model="formData.description" :maxlength="512" show-word-limit auto-height placeholder="请输入描述" />
        </wd-form-item>
        <wd-form-item title="命中动作" title-width="200rpx" prop="action">
          <wd-radio-group v-model="formData.action" type="button">
            <wd-radio
              v-for="dict in getIntDictOptions(DICT_TYPE.AI_SENSITIVE_WORD_ACTION)"
              :key="dict.value"
              :value="dict.value"
            >
              {{ dict.label }}
            </wd-radio>
          </wd-radio-group>
          <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
            {{ actionTip }}
          </view>
        </wd-form-item>
        <wd-form-item
          v-if="formData.action === AiSensitiveWordActionEnum.REPLACE"
          title="替换文本"
          title-width="200rpx"
          prop="replacement"
        >
          <wd-input v-model="formData.replacement" :maxlength="64" clearable placeholder="请输入替换文本" />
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
      </wd-cell-group>

      <!-- 敏感词 -->
      <view class="mx-24rpx mt-24rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-12rpx flex items-center justify-between gap-16rpx">
          <text class="text-28rpx text-[#333] font-semibold">
            <text class="text-[#f5222d]">*</text>敏感词（{{ formData.words?.length ?? 0 }}）
          </text>
          <view class="flex items-center gap-16rpx">
            <wd-button size="small" variant="plain" @click="handleOpenBatch">
              批量添加
            </wd-button>
            <wd-button v-if="formData.words?.length" size="small" type="danger" variant="plain" @click="handleClearWords">
              清空
            </wd-button>
          </view>
        </view>
        <view class="flex items-center gap-16rpx">
          <view class="min-w-0 flex-1 rounded-8rpx bg-[#f5f5f5] px-20rpx">
            <wd-input
              v-model="wordInput"
              :maxlength="WORD_MAX_LENGTH"
              clearable
              confirm-type="done"
              placeholder="输入敏感词后点添加"
              @confirm="handleAddWord"
            />
          </view>
          <wd-button size="small" type="primary" @click="handleAddWord">
            添加
          </wd-button>
        </view>
        <view class="mt-8rpx text-22rpx text-[#999]">
          匹配时忽略大小写、全半角和繁简体；最多 {{ WORD_MAX_COUNT }} 个
        </view>
        <wd-form-item prop="words" custom-class="!p-0">
          <scroll-view v-if="formData.words?.length" scroll-y class="mt-16rpx max-h-480rpx">
            <view class="flex flex-wrap gap-12rpx">
              <wd-tag
                v-for="(word, index) in formData.words"
                :key="word"
                variant="light"
                closable
                @close="handleRemoveWord(index)"
              >
                {{ word }}
              </wd-tag>
            </view>
          </scroll-view>
        </wd-form-item>
      </view>
    </wd-form>

    <!-- 批量添加 -->
    <wd-popup
      v-model="batchVisible"
      position="bottom"
      root-portal
      safe-area-inset-bottom
      custom-style="border-radius: 32rpx 32rpx 0 0;"
    >
      <view class="px-24rpx pb-28rpx pt-24rpx">
        <view class="mb-20rpx flex items-center justify-between gap-16rpx">
          <text class="text-32rpx text-[#222] font-semibold">批量添加敏感词</text>
          <wd-icon name="close" size="36rpx" color="#999" @click="batchVisible = false" />
        </view>
        <wd-textarea
          v-model="batchText"
          :maxlength="-1"
          custom-class="rounded-8rpx bg-[#f5f5f5]"
          placeholder="每行一个，支持粘贴多行"
        />
        <view class="mt-24rpx">
          <wd-button type="primary" block @click="handleConfirmBatch">
            添加
          </wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
