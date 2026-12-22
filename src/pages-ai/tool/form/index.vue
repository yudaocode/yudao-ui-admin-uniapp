<!-- 工具新增和编辑表单：保存为私有；编辑时可按已保存的配置试运行 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiToolSaveReqVO, AiToolTestRespVO } from '@/api/ai/tool'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createToolMy, getToolBeanNameList, getToolMy, testToolMy, updateToolMy } from '@/api/ai/tool'
import { useAccess } from '@/hooks/useAccess'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { AiScriptTypeEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { isRecord } from '@/utils/is'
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

const INPUT_SCHEMA_PLACEHOLDER = '如 {"type":"object","properties":{"orderNo":{"type":"string","description":"订单号"}},"required":["orderNo"]}'
const TEST_ARGUMENTS_PLACEHOLDER = 'JSON 对象，如 {"orderNo":"A001"}；不填按 {} 执行'

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}工具`)
const formLoading = ref(false)
const formData = ref<Partial<AiToolSaveReqVO>>({
  type: AiScriptTypeEnum.JAVASCRIPT,
  needConfirm: false,
  status: CommonStatusEnum.ENABLE,
  version: '1.0.0',
})
const formSchema = createFormSchema({
  name: [{ required: true, message: '工具名称不能为空' }],
  code: [
    { required: true, message: '工具标识不能为空' },
    { pattern: /^[a-z]\w{0,63}$/i, message: '工具标识需以字母开头，只能包含字母、数字、下划线' },
  ],
  description: [{ required: true, message: '工具描述不能为空' }],
  type: [{ required: true, message: '脚本类型不能为空' }],
  beanName: [{ required: () => formData.value.type === AiScriptTypeEnum.BEAN, message: 'Bean 名称不能为空' }],
  scriptCode: [
    { required: () => formData.value.type !== AiScriptTypeEnum.BEAN, message: '脚本代码不能为空' },
    {
      // Bean 类型不提交脚本代码，不校验隐藏内容
      validator: value => formData.value.type === AiScriptTypeEnum.BEAN || String(value).length <= 100000,
      message: '脚本代码长度不能超过 100000 个字符',
    },
  ],
  version: [{ pattern: /^\d+\.\d+\.\d+$/, message: '版本号格式为 主版本.次版本.修订号' }],
  inputSchema: [{ validator: value => isJsonObjectText(String(value)) || '需为合法 JSON 对象' }],
  outputSchema: [{ validator: value => isJsonObjectText(String(value)) || '需为合法 JSON 对象' }],
  status: [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()
const beanNameColumns = ref<{ label: string, value: string }[]>([]) // 可选的内置工具 Bean 名称
const scriptTip = computed(() => formData.value.type === AiScriptTypeEnum.GROOVY
  ? 'Groovy 脚本与后端同进程执行、没有隔离：需要平台开启 yudao.ai.custom-tool.groovy-enabled'
  : 'JavaScript 只做数据转换：定义 function main(input)，返回值作为工具结果')
const scriptPlaceholder = computed(() => formData.value.type === AiScriptTypeEnum.GROOVY
  ? 'import java.util.Map;\n\npublic class MyTool {\n    public Object execute(Map<String, Object> arguments) {\n        return "结果";\n    }\n}'
  : 'function main(input) {\n  return { result: input.a + input.b }\n}')
const testing = ref(false)
const testArguments = ref('') // 试运行的入参
const testResult = ref<AiToolTestRespVO>() // 本次打开后最近一次试运行结果

/** 是否为 JSON 对象文本 */
function isJsonObjectText(text: string) {
  try {
    return isRecord(JSON.parse(text))
  } catch {
    return false
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/tool/index')
}

/** 加载内置工具 Bean 名称 */
async function loadBeanNames() {
  const names = await getToolBeanNameList()
  beanNameColumns.value = names.map(name => ({ label: name, value: name }))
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
  const data = await getToolMy(id)
  if (!data) {
    toast.warning('记录不存在或已删除')
    return delay(handleBack) // 工具不存在或不属于当前用户
  }
  // 只回填保存字段，引用 Agent、公开状态等不随表单提交
  formData.value = {
    id: data.id,
    code: data.code,
    name: data.name,
    description: data.description,
    category: data.category,
    type: data.type,
    inputSchema: data.inputSchema,
    outputSchema: data.outputSchema,
    beanName: data.beanName,
    scriptCode: data.scriptCode,
    needConfirm: data.needConfirm,
    status: data.status,
    version: data.version,
  }
}

/** 试运行：按已保存的配置执行 */
async function handleTest() {
  if (!formData.value.id || !hasAccessByCodes(['ai:tool:update'])) {
    return
  }
  if (testArguments.value.trim() && !isJsonObjectText(testArguments.value)) {
    toast.warning('入参需为合法 JSON 对象')
    return
  }
  testResult.value = undefined
  testing.value = true
  try {
    testResult.value = await testToolMy(formData.value.id, testArguments.value)
  } finally {
    testing.value = false
  }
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
    const data = { ...formData.value } as AiToolSaveReqVO
    // 只提交当前脚本类型的实现字段
    if (data.type === AiScriptTypeEnum.BEAN) {
      data.scriptCode = undefined
    } else {
      data.beanName = undefined
    }
    if (formData.value.id) {
      await updateToolMy(data)
      toast.success('修改成功')
    } else {
      await createToolMy(data)
      toast.success('新增成功')
    }
    uni.$emit('ai:tool:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  loadBeanNames()
  getDetail()
})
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
        <wd-form-item title="工具名称" title-width="220rpx" prop="name">
          <wd-input v-model="formData.name" :maxlength="100" clearable placeholder="请输入工具名称" />
        </wd-form-item>
        <wd-form-item title="工具标识" title-width="220rpx" prop="code">
          <wd-input v-model="formData.code" :maxlength="64" clearable placeholder="如 query_order" />
          <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
            模型调用时使用的函数名：字母开头，只能包含字母、数字、下划线
          </view>
        </wd-form-item>
        <wd-form-item title="工具描述" title-width="220rpx" prop="description">
          <wd-textarea v-model="formData.description" :maxlength="1000" show-word-limit auto-height placeholder="告诉模型这个工具能做什么、什么时候调用" />
        </wd-form-item>
        <wd-form-item title="分类" title-width="220rpx" prop="category">
          <wd-input v-model="formData.category" :maxlength="64" clearable placeholder="如 查询、通知" />
        </wd-form-item>
        <wd-form-item title="版本号" title-width="220rpx" prop="version">
          <wd-input v-model="formData.version" :maxlength="32" clearable placeholder="如 1.0.0" />
        </wd-form-item>
        <wd-form-item title="状态" title-width="220rpx" prop="status" center>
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
        <wd-form-item title="调用前确认" title-width="220rpx" prop="needConfirm" center>
          <wd-switch v-model="formData.needConfirm" />
          <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
            开启后，Agent 调用该工具前需要用户在对话中确认
          </view>
        </wd-form-item>
      </wd-cell-group>

      <!-- 工具实现 -->
      <view class="px-24rpx pb-12rpx pt-24rpx text-26rpx text-[#999]">
        工具实现
      </view>
      <wd-cell-group border>
        <wd-form-item title="脚本类型" title-width="220rpx" prop="type">
          <wd-radio-group v-model="formData.type" type="button">
            <wd-radio
              v-for="dict in getIntDictOptions(DICT_TYPE.AI_SCRIPT_TYPE)"
              :key="dict.value"
              :value="dict.value"
            >
              {{ dict.label }}
            </wd-radio>
          </wd-radio-group>
        </wd-form-item>
        <template v-if="formData.type === AiScriptTypeEnum.BEAN">
          <yd-form-picker
            v-model="formData.beanName"
            label="Bean 名称"
            label-width="220rpx"
            prop="beanName"
            :columns="beanNameColumns"
            filterable
            clearable
            placeholder="请选择 Bean 名称"
          />
          <view class="bg-white px-30rpx pb-16rpx text-22rpx text-[#999] leading-32rpx">
            后端已注册的工具 Bean，由开发者在代码中实现
          </view>
        </template>
        <wd-form-item v-else title="脚本代码" title-width="220rpx" prop="scriptCode">
          <view class="mb-8rpx text-22rpx text-[#999] leading-32rpx">
            {{ scriptTip }}
          </view>
          <wd-textarea
            v-model="formData.scriptCode"
            auto-height
            custom-textarea-class="font-mono"
            :placeholder="scriptPlaceholder"
          />
        </wd-form-item>
        <wd-form-item title="入参 Schema" title-width="220rpx" prop="inputSchema">
          <view class="mb-8rpx text-22rpx text-[#999] leading-32rpx">
            JSON Schema 对象，告诉模型如何组装入参；不填表示无入参
          </view>
          <wd-textarea
            v-model="formData.inputSchema"
            auto-height
            custom-textarea-class="font-mono"
            :placeholder="INPUT_SCHEMA_PLACEHOLDER"
          />
        </wd-form-item>
        <wd-form-item title="出参 Schema" title-width="220rpx" prop="outputSchema">
          <wd-textarea
            v-model="formData.outputSchema"
            auto-height
            custom-textarea-class="font-mono"
            placeholder="JSON Schema 对象，仅用于说明返回结构，可不填"
          />
        </wd-form-item>
      </wd-cell-group>
    </wd-form>

    <!-- 试运行：按已保存的配置执行 -->
    <view v-if="props.id && hasAccessByCodes(['ai:tool:update'])" class="mx-24rpx mt-24rpx rounded-12rpx bg-white p-24rpx">
      <view class="mb-12rpx text-28rpx text-[#333] font-semibold">
        试运行
      </view>
      <wd-textarea
        v-model="testArguments"
        auto-height
        custom-class="rounded-8rpx bg-[#f5f5f5]"
        custom-textarea-class="font-mono"
        :placeholder="TEST_ARGUMENTS_PLACEHOLDER"
      />
      <view class="mt-16rpx flex items-center gap-16rpx">
        <wd-button size="small" variant="plain" icon="play-circle" :loading="testing" @click="handleTest">
          试运行
        </wd-button>
        <text class="min-w-0 flex-1 text-22rpx text-[#999]">按已保存的配置执行，修改后请先保存</text>
      </view>
      <!-- 试运行结果 -->
      <view v-if="testResult" class="mt-20rpx rounded-8rpx p-20rpx" :class="testResult.success ? 'bg-[#f6ffed]' : 'bg-[#fff2f0]'">
        <view class="text-28rpx font-semibold" :class="testResult.success ? 'text-[#52c41a]' : 'text-[#f5222d]'">
          {{ testResult.success ? '执行成功' : '执行失败' }}，耗时 {{ testResult.elapsedMs }} ms
        </view>
        <view class="mt-8rpx whitespace-pre-wrap break-all text-24rpx text-[#666] leading-36rpx font-mono">
          {{ testResult.result || '（空）' }}
        </view>
      </view>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button
        type="primary"
        block
        :loading="formLoading"
        :disabled="testing"
        @click="handleSubmit"
      >
        保存
      </wd-button>
    </view>
  </view>
</template>
