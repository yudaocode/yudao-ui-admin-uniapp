<!-- 模型新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiModelRespVO, AiModelSaveReqVO } from '@/api/ai/model/model'
import type { AiReasoningFormRow, AiReasoningFormValue } from '@/pages-ai/utils'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createModel, getModel, updateModel } from '@/api/ai/model/model'
import { getIntDictOptions } from '@/hooks/useDict'
import { buildReasoningSaveData, validateReasoningFormValue } from '@/pages-ai/utils'
import { delay, navigateBackPlus } from '@/utils'
import { toFiniteNumber } from '@/utils/number'
import { AI_MODEL_INPUT_MODALITY_OPTIONS, AI_REASONING_PRESETS, AiModelInputModalityEnum, AiModelTypeEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

import ModelProviderFormPicker from '../../provider/components/model-provider-form-picker.vue'

const props = defineProps<{
  id?: number | any
  providerId?: number | any // 新增时默认的供应商
  platform?: string // 新增时默认的平台
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

/** 思考配置的档位行：只在表单内编辑，提交时转换成 reasoningConfig */
interface ReasoningRow extends AiReasoningFormRow {
  key: number // 行标识
}

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}模型`)
const formLoading = ref(false)
const formData = ref<Partial<AiModelSaveReqVO>>({
  providerId: parseId(props.providerId),
  name: '',
  description: '',
  iconUrl: '',
  model: '',
  platform: props.platform || '',
  type: undefined,
  sort: undefined,
  status: CommonStatusEnum.ENABLE,
  temperature: undefined,
  topP: undefined,
  topK: undefined,
  contextTokens: undefined,
  maxOutputTokens: undefined,
  inputModalities: [AiModelInputModalityEnum.TEXT],
})
const formSchema = createFormSchema({
  providerId: [{ required: true, message: '模型供应商不能为空' }],
  name: [{ required: true, message: '模型名字不能为空' }],
  model: [{ required: true, message: '模型标识不能为空' }],
  platform: [{ required: true, message: '所属平台不能为空' }],
  type: [{ required: true, message: '模型类型不能为空' }],
  sort: [{ required: true, message: '排序不能为空' }],
  status: [{ required: true, message: '状态不能为空' }],
  temperature: [{ required: () => formData.value.type === AiModelTypeEnum.CHAT, message: '温度参数不能为空' }],
  contextTokens: [{ required: () => formData.value.type === AiModelTypeEnum.CHAT, message: '上下文窗口不能为空' }],
  maxOutputTokens: [{ required: () => formData.value.type === AiModelTypeEnum.CHAT, message: '输出 Token 上限不能为空' }],
})
const formRef = ref<FormInstance>()

const reasoningEnabled = ref(false)
const reasoningRows = ref<ReasoningRow[]>([]) // 档位行，从低到高
const reasoningDefault = ref('')
const reasoningPresetKey = ref<string>() // 选中的预设
let reasoningRowKey = 0 // 档位行标识的自增值
const reasoningTip = computed(() => {
  const tip = '档位从低到高排列，off 表示发送关闭思考的参数；思考参数需按厂商文档核对。思考 Token 也计入回复 Token 数，档位越高越可能截断。'
  const note = AI_REASONING_PRESETS.find(preset => preset.key === reasoningPresetKey.value)?.note
  return note ? `${note}；${tip}` : tip
}) // 思考配置提示：选中预设的说明 + 通用说明
const reasoningLevelOptions = computed(() => {
  const levels = reasoningRows.value.map(row => row.level.trim()).filter(level => level)
  return Array.from(new Set(levels)).map(level => ({ label: level, value: level }))
}) // 默认档位的可选项

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/model/model/index')
}

/** 创建档位行 */
function createReasoningRow(level = '', options: Record<string, unknown> = {}): ReasoningRow {
  return {
    key: ++reasoningRowKey,
    level,
    options: JSON.stringify(options),
  }
}

/** 设置思考配置的表单值 */
function setReasoningForm(data?: AiModelRespVO) {
  const levels = data?.reasoningConfig?.levels || []
  reasoningEnabled.value = levels.length > 0
  reasoningRows.value = levels.map(item => createReasoningRow(item.level, item.options))
  reasoningDefault.value = data?.reasoningConfig?.defaultLevel || ''
  reasoningPresetKey.value = undefined
}

/** 切换思考配置开关：首次打开时补一行空档位 */
function handleReasoningEnabledChange({ value }: { value: boolean }) {
  if (value && reasoningRows.value.length === 0) {
    reasoningRows.value.push(createReasoningRow())
  }
}

/** 从预设填入档位、思考参数和默认档位 */
function handleReasoningPresetChange(key?: string) {
  const preset = AI_REASONING_PRESETS.find(item => item.key === key)
  if (!preset) {
    return
  }
  reasoningRows.value = preset.levels.map(([level, options]) => createReasoningRow(level, options))
  reasoningDefault.value = preset.defaultLevel
}

/** 添加档位行 */
function handleReasoningRowAdd() {
  reasoningRows.value.push(createReasoningRow())
}

/** 上下移动档位行 */
function handleReasoningRowMove(index: number, offset: number) {
  const rows = reasoningRows.value
  const target = index + offset
  if (target < 0 || target >= rows.length) {
    return
  }
  const [row] = rows.splice(index, 1)
  rows.splice(target, 0, row)
}

/** 删除档位行；删除的是默认档位时清空默认档位 */
function handleReasoningRowDelete(index: number) {
  const [row] = reasoningRows.value.splice(index, 1)
  if (row && row.level.trim() === reasoningDefault.value) {
    reasoningDefault.value = ''
  }
}

/** 获得思考配置的表单值，用于校验和构建提交数据 */
function getReasoningFormValue(): AiReasoningFormValue {
  return {
    enabled: reasoningEnabled.value,
    rows: reasoningRows.value,
    defaultLevel: reasoningDefault.value,
  }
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
  try {
    const data = await getModel(id)
    // 打开前已被删除
    if (!data) {
      toast.warning('模型不存在或已被删除')
      return delay(handleBack)
    }
    // 保留已配置的 image、video，并补上必选的 text
    const inputModalities = data.inputModalities || []
    data.inputModalities = inputModalities.includes(AiModelInputModalityEnum.TEXT)
      ? inputModalities
      : [AiModelInputModalityEnum.TEXT, ...inputModalities]
    formData.value = data
    setReasoningForm(data)
  } catch (error) {
    handleBack()
    throw error
  }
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
  // 校验思考配置，仅聊天模型
  let reasoningData: ReturnType<typeof buildReasoningSaveData> | undefined
  if (formData.value.type === AiModelTypeEnum.CHAT) {
    const reasoningValue = getReasoningFormValue()
    const reasoningError = validateReasoningFormValue(reasoningValue)
    if (reasoningError) {
      toast.warning(reasoningError)
      return
    }
    reasoningData = buildReasoningSaveData(reasoningValue)
  }

  formLoading.value = true
  try {
    // 复制一份再删除字段，避免提交失败后表单丢失聊天参数
    const data = { ...formData.value, ...reasoningData } as AiModelSaveReqVO
    if (data.type !== AiModelTypeEnum.CHAT) {
      delete data.temperature
      delete data.topP
      delete data.topK
      delete data.contextTokens
      delete data.maxOutputTokens
      delete data.inputModalities
      delete data.reasoningConfig
    }
    if (formData.value.id) {
      await updateModel(data)
      toast.success('修改成功')
    } else {
      await createModel(data)
      toast.success('新增成功')
    }
    uni.$emit('ai:model:reload')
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
    <view class="pb-160rpx">
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <yd-form-picker
            v-model="formData.platform"
            label="所属平台"
            label-width="220rpx"
            prop="platform"
            :dict-type="DICT_TYPE.AI_PLATFORM"
            dict-kind="str"
            placeholder="请选择平台"
          />
          <yd-form-picker
            v-model="formData.type"
            label="模型类型"
            label-width="220rpx"
            prop="type"
            :dict-type="DICT_TYPE.AI_MODEL_TYPE"
            placeholder="请选择模型类型"
            :disabled="!!props.id"
          />
          <ModelProviderFormPicker v-model="formData.providerId" prop="providerId" />
          <wd-form-item title="模型名字" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" clearable :maxlength="64" placeholder="请输入模型名字" />
          </wd-form-item>
          <wd-form-item title="模型标识" title-width="220rpx" prop="model">
            <wd-input v-model="formData.model" clearable :maxlength="100" placeholder="请输入模型标识" />
          </wd-form-item>
          <wd-form-item title="模型图标" title-width="220rpx" prop="iconUrl">
            <yd-upload-img v-model="formData.iconUrl" />
          </wd-form-item>
          <wd-form-item title="模型简介" title-width="220rpx" prop="description">
            <wd-textarea
              v-model="formData.description"
              placeholder="选填，展示在模型选择框中，例如：通用推荐"
              :maxlength="255"
              show-word-limit
              clearable
            />
          </wd-form-item>
          <wd-form-item title="模型排序" title-width="220rpx" prop="sort">
            <wd-input-number :model-value="formData.sort ?? ''" allow-null :min="0" :precision="0" @update:model-value="value => formData.sort = toFiniteNumber(value)" />
          </wd-form-item>
          <wd-form-item title="开启状态" title-width="220rpx" prop="status" center>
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
          <!-- 聊天模型专属参数 -->
          <template v-if="formData.type === AiModelTypeEnum.CHAT">
            <wd-form-item title="温度参数" title-width="220rpx" prop="temperature">
              <wd-input-number :model-value="formData.temperature ?? ''" allow-null :min="0" :max="2" :step="0.1" :precision="2" @update:model-value="value => formData.temperature = toFiniteNumber(value)" />
            </wd-form-item>
            <wd-form-item title="Top-P" title-width="220rpx" prop="topP">
              <wd-input-number :model-value="formData.topP ?? ''" allow-null :min="0" :max="1" :step="0.1" :precision="2" placeholder="厂商默认" @update:model-value="value => formData.topP = toFiniteNumber(value)" />
              <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
                核采样参数，取值 0 ~ 1；选填，为空时使用厂商默认值
              </view>
            </wd-form-item>
            <wd-form-item title="Top-K" title-width="220rpx" prop="topK">
              <wd-input-number :model-value="formData.topK ?? ''" allow-null :min="1" :precision="0" placeholder="厂商默认" @update:model-value="value => formData.topK = toFiniteNumber(value)" />
              <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
                候选词采样个数；选填，为空时使用厂商默认值。OpenAI 协议的平台没有该参数，不发送
              </view>
            </wd-form-item>
            <wd-form-item title="上下文窗口" title-width="220rpx" prop="contextTokens">
              <wd-input-number :model-value="formData.contextTokens ?? ''" allow-null :min="1" :precision="0" placeholder="请输入上下文窗口" @update:model-value="value => formData.contextTokens = toFiniteNumber(value)" />
            </wd-form-item>
            <wd-form-item title="输出 Token 上限" title-width="220rpx" prop="maxOutputTokens">
              <wd-input-number :model-value="formData.maxOutputTokens ?? ''" allow-null :min="1" :precision="0" placeholder="请输入输出 Token 上限" @update:model-value="value => formData.maxOutputTokens = toFiniteNumber(value)" />
            </wd-form-item>
            <wd-form-item title="输入能力" title-width="220rpx" prop="inputModalities">
              <wd-checkbox-group v-model="formData.inputModalities" inline>
                <wd-checkbox
                  v-for="item in AI_MODEL_INPUT_MODALITY_OPTIONS"
                  :key="item.value"
                  :name="item.value"
                  :disabled="item.disabled"
                >
                  {{ item.label }}
                </wd-checkbox>
              </wd-checkbox-group>
            </wd-form-item>
          </template>
        </wd-cell-group>
      </wd-form>

      <!-- 思考配置：仅聊天模型 -->
      <view v-if="formData.type === AiModelTypeEnum.CHAT" class="mx-24rpx mt-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
        <view class="flex items-center justify-between">
          <text class="text-28rpx text-[#333] font-semibold">思考配置</text>
          <wd-switch v-model="reasoningEnabled" @change="handleReasoningEnabledChange" />
        </view>
        <view class="mt-12rpx text-22rpx text-[#999] leading-36rpx">
          {{ reasoningTip }}
        </view>
        <template v-if="reasoningEnabled">
          <yd-form-picker
            v-model="reasoningPresetKey"
            label="从预设填入"
            label-width="200rpx"
            :columns="AI_REASONING_PRESETS"
            label-key="name"
            value-key="key"
            placeholder="选择预设"
            clearable
            @confirm="handleReasoningPresetChange"
          />
          <view
            v-for="(row, index) in reasoningRows"
            :key="row.key"
            class="mt-16rpx rounded-12rpx bg-[#f7f8fa] p-16rpx"
          >
            <view class="flex items-center gap-12rpx">
              <wd-input v-model="row.level" class="flex-1" placeholder="档位值，如 high" />
              <wd-icon name="arrow-up" size="36rpx" :color="index === 0 ? '#ccc' : '#666'" @click="handleReasoningRowMove(index, -1)" />
              <wd-icon name="arrow-down" size="36rpx" :color="index === reasoningRows.length - 1 ? '#ccc' : '#666'" @click="handleReasoningRowMove(index, 1)" />
              <wd-icon name="delete" size="36rpx" color="#f5222d" @click="handleReasoningRowDelete(index)" />
            </view>
            <wd-textarea v-model="row.options" class="mt-12rpx" placeholder="思考参数 JSON 对象" :maxlength="2000" auto-height />
          </view>
          <view class="mt-16rpx">
            <wd-button size="small" variant="plain" @click="handleReasoningRowAdd">
              添加档位
            </wd-button>
          </view>
          <yd-form-picker
            v-model="reasoningDefault"
            label="默认档位"
            label-width="200rpx"
            :columns="reasoningLevelOptions"
            placeholder="请选择默认档位"
          />
        </template>
      </view>
    </view>

    <!-- 底部保存按钮 -->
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
