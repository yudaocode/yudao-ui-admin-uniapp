<!-- MCP 新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiMcpConnectRespVO, AiMcpSaveReqVO, AiMcpTool } from '@/api/ai/mcp'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createMcpMy, getMcpMy, testMcp, updateMcpMy } from '@/api/ai/mcp'
import { useAccess } from '@/hooks/useAccess'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { AI_MCP_TRANSPORT_OPTIONS, AiMcpTransportEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatMsDuration } from '@/utils/date'
import { parseId } from '@/utils/id'
import { toFiniteNumber } from '@/utils/number'
import { isRecord } from '@/utils/is'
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

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'} MCP`)
const formLoading = ref(false)
const formData = ref({
  id: undefined as number | undefined,
  name: '',
  transport: AiMcpTransportEnum.HTTP as string,
  url: '',
  status: CommonStatusEnum.ENABLE as number,
  description: '',
  requestTimeoutMs: null as number | null,
  headersText: '', // 远程：请求头
  command: '', // 本地：启动命令
  argsText: '', // 本地：参数，每行一个
  envText: '', // 本地：环境变量
  cwd: '', // 本地：工作目录
}) // 表单数据：连接配置的输入项提交前再组装
const formSchema = createFormSchema({
  name: [{ required: true, message: 'MCP 名称不能为空' }],
  transport: [{ required: true, message: '传输方式不能为空' }],
  url: [{ required: () => formData.value.transport === AiMcpTransportEnum.HTTP, message: '服务地址不能为空' }],
  headersText: [{ validator: value => !!parseJsonObject(String(value)) || '请求头需为合法 JSON 对象' }],
  command: [{ required: () => formData.value.transport === AiMcpTransportEnum.STDIO, message: '本地类型必须填写启动命令（如 npx）' }],
  envText: [{ validator: value => !!parseJsonObject(String(value)) || '环境变量需为合法 JSON 对象' }],
  status: [{ required: true, message: '状态不能为空' }],
  requestTimeoutMs: [{ type: 'number', min: 1000, max: 600000, message: '请求超时需在 1000 ~ 600000 毫秒之间' }],
})
const formRef = ref<FormInstance>()
const transportOptions = computed(() => AI_MCP_TRANSPORT_OPTIONS.filter(
  item => item.value !== AiMcpTransportEnum.STDIO || hasAccessByCodes(['ai:mcp:stdio']),
)) // 没有 ai:mcp:stdio 权限时不提供本地进程（服务端同样校验）
const testing = ref(false) // 测试连接中
const testResult = ref<AiMcpConnectRespVO>() // 本次打开后最近一次测试结果
const tools = ref<AiMcpTool[]>([]) // 可勾选的工具：编辑时回显已保存的快照，测试成功后替换为本轮结果
const toolsConfig = ref<string>() // 工具列表对应的连接配置（MCP 配置预览）；新增未测试时为空
const selectedTools = ref<string[]>([])
const confirmTools = ref<string[]>([]) // 调用前需要用户确认的工具

const previewConfig = computed(() => {
  const config = buildConfig()
  return config ? JSON.stringify(config, null, 2) : ''
})
const toolsExpired = computed(() => toolsConfig.value !== undefined && toolsConfig.value !== previewConfig.value) // 测试成功（或打开回显）后，又修改了连接配置
const saveDisabled = computed(() => !props.id && (
  !testResult.value?.connectable
  || toolsConfig.value === undefined
  || toolsExpired.value
  || selectedTools.value.length === 0
)) // 新增时：最近一次测试成功，且至少勾选一个工具，才能保存
const toolsEmptyText = computed(() => {
  if (testResult.value?.connectable && toolsConfig.value === previewConfig.value) {
    return '未发现可用工具'
  }
  return props.id ? '暂无已发现的工具，请先测试连接' : '请先测试连接，成功后至少勾选一个工具'
})

/** 解析 JSON 对象：非法 JSON 或非对象时返回 undefined */
function parseJsonObject(text?: string): Record<string, any> | undefined {
  if (!text?.trim()) {
    return undefined
  }
  try {
    const value = JSON.parse(text)
    return isRecord(value) ? value : undefined
  } catch {
    return undefined
  }
}

/** 是否为空对象 */
function isEmptyObject(value?: Record<string, any>) {
  return !value || Object.keys(value).length === 0
}

/** 组装 MCP 配置 */
function buildConfig(): Record<string, any> | undefined {
  const data = formData.value
  const config: Record<string, any> = { transport: data.transport }
  if (data.transport === AiMcpTransportEnum.STDIO) {
    const command = data.command.trim()
    if (!command) {
      return undefined
    }
    config.command = command
    const args = data.argsText.split('\n').map(item => item.trim()).filter(item => item.length > 0)
    if (args.length > 0) {
      config.args = args
    }
    const env = parseJsonObject(data.envText)
    if (!isEmptyObject(env)) {
      config.env = env
    }
    const cwd = data.cwd.trim()
    if (cwd) {
      config.cwd = cwd
    }
  } else {
    const url = data.url?.trim()
    if (!url) {
      return undefined
    }
    config.url = url
    const headers = parseJsonObject(data.headersText)
    if (!isEmptyObject(headers)) {
      config.headers = headers
    }
  }
  return config
}

/** 校验并组装请求：保存、测试连接共用；connectOnly 为 true 时只校验连接字段 */
async function buildSubmitData(connectOnly = false): Promise<AiMcpSaveReqVO | undefined> {
  const { valid } = await formRef.value!.validate(connectOnly
    ? ['transport', 'url', 'headersText', 'command', 'envText', 'requestTimeoutMs']
    : undefined)
  if (!valid) {
    return undefined
  }
  const data = formData.value
  const isStdio = data.transport === AiMcpTransportEnum.STDIO
  const config = buildConfig()
  // 只提交表单字段：回显的 toolSchemas 等不随表单保存，工具快照由后端按连接配置实时获取
  return {
    id: data.id,
    name: data.name,
    transport: data.transport,
    url: isStdio ? undefined : config?.url,
    headers: (isStdio ? undefined : parseJsonObject(data.headersText)) ?? {}, // 传空对象，确保能清空请求头
    config: JSON.stringify(config),
    status: data.status,
    description: data.description,
    requestTimeoutMs: data.requestTimeoutMs ?? undefined,
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/mcp/index')
}

/** 加载详情：回显连接配置、已保存的工具快照与允许的工具 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  const data = await getMcpMy(id)
  // 不存在或不是本人的 MCP：返回，避免停留在空表单里保存
  if (!data) {
    toast.warning('MCP 不存在或无权编辑')
    return delay(handleBack)
  }
  const config = parseJsonObject(data.config) ?? {}
  const headers = isEmptyObject(config.headers) ? data.headers : config.headers
  formData.value = {
    id: data.id,
    name: data.name,
    transport: data.transport,
    url: config.url || data.url || '',
    status: data.status,
    description: data.description || '',
    requestTimeoutMs: data.requestTimeoutMs ?? null,
    headersText: isEmptyObject(headers) ? '' : JSON.stringify(headers, null, 2),
    command: config.command ?? '',
    argsText: Array.isArray(config.args) ? config.args.join('\n') : '',
    envText: isEmptyObject(config.env) ? '' : JSON.stringify(config.env, null, 2),
    cwd: config.cwd ?? '',
  }
  tools.value = data.toolSchemas ?? []
  toolsConfig.value = previewConfig.value
  selectedTools.value = (data.allowedTools ?? []).filter(name => tools.value.some(tool => tool.name === name))
  confirmTools.value = data.confirmTools ?? []
}

/** 测试连接：按当前表单（含未保存的修改）的连接配置试连，不保存配置 */
async function handleTest() {
  const data = await buildSubmitData(true)
  if (!data) {
    return
  }
  const config = previewConfig.value // 测试期间修改了连接配置，结果按测试时的配置判定过期
  // 先清空上次结果：本次失败或请求异常时，不沿用旧的成功结果启用新增保存
  testResult.value = undefined
  testing.value = true
  try {
    testResult.value = await testMcp({
      transport: formData.value.transport,
      url: data.url,
      headers: data.headers,
      config: data.config,
      requestTimeoutMs: data.requestTimeoutMs,
    })
    if (!testResult.value.connectable) {
      return
    }
    // 连通成功：本轮工具替换列表；连接配置未变时保留仍存在的勾选，变化时需重新勾选
    const selected = toolsConfig.value !== config ? [] : selectedTools.value
    tools.value = testResult.value.tools ?? []
    toolsConfig.value = config
    selectedTools.value = selected.filter(name => tools.value.some(tool => tool.name === name))
  } finally {
    testing.value = false
  }
}

/** 全选 / 取消全选 */
function handleToggleAll() {
  selectedTools.value = selectedTools.value.length === tools.value.length ? [] : tools.value.map(tool => tool.name)
}

/** 切换调用前确认 */
function handleToolConfirmChange(name: string, checked: boolean) {
  confirmTools.value = checked
    ? [...confirmTools.value, name]
    : confirmTools.value.filter(item => item !== name)
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  const data = await buildSubmitData()
  if (!data) {
    return
  }
  if (saveDisabled.value) {
    toast.warning('请先测试连接，并至少勾选一个允许 Agent 使用的工具')
    return
  }
  // 允许的工具：连接配置修改后未重新测试（工具已过期）时提交空列表，由后端清空；否则提交勾选
  data.allowedTools = toolsExpired.value ? [] : selectedTools.value
  // 调用前确认的工具：只保留仍被允许的工具
  data.confirmTools = confirmTools.value.filter(name => data.allowedTools!.includes(name))

  formLoading.value = true
  try {
    if (formData.value.id) {
      await updateMcpMy(data)
      toast.success('修改成功')
    } else {
      await createMcpMy(data)
      toast.success('新增成功')
    }
    uni.$emit('ai:mcp:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  try {
    await getDetail()
  } catch (error) {
    handleBack()
    throw error
  }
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

    <!-- 表单区域 -->
    <wd-form ref="formRef" :model="formData" :schema="formSchema">
      <wd-cell-group border>
        <wd-form-item title="MCP 名称" title-width="220rpx" prop="name">
          <wd-input v-model="formData.name" :maxlength="100" clearable placeholder="请输入 MCP 名称" />
        </wd-form-item>
        <wd-form-item title="传输方式" title-width="220rpx" prop="transport">
          <wd-radio-group v-model="formData.transport" type="button">
            <wd-radio v-for="item in transportOptions" :key="item.value" :value="item.value">
              {{ item.label }}
            </wd-radio>
          </wd-radio-group>
          <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
            本地进程（stdio）默认关闭，仅开启后由拥有 ai:mcp:stdio 权限的平台管理员登记；服务端会再次校验
          </view>
        </wd-form-item>

        <!-- 远程配置 -->
        <template v-if="formData.transport === AiMcpTransportEnum.HTTP">
          <wd-form-item title="服务地址" title-width="220rpx" prop="url">
            <wd-input v-model="formData.url" :maxlength="200" clearable placeholder="如 https://xxx/mcp" />
          </wd-form-item>
          <wd-form-item title="请求头(JSON)" title-width="220rpx" prop="headersText">
            <wd-textarea
              v-model="formData.headersText"
              :maxlength="500"
              auto-height
              :placeholder="`如 ${JSON.stringify({ Authorization: 'Bearer xxx' })}`"
            />
          </wd-form-item>
        </template>
        <!-- 本地进程配置 -->
        <template v-else>
          <wd-form-item title="启动命令" title-width="220rpx" prop="command">
            <wd-input v-model="formData.command" :maxlength="100" clearable placeholder="如 npx" />
          </wd-form-item>
          <wd-form-item title="参数" title-width="220rpx" prop="argsText">
            <wd-textarea
              v-model="formData.argsText"
              auto-height
              placeholder="每行一个参数，如 -y 换行 @modelcontextprotocol/server-everything"
            />
          </wd-form-item>
          <wd-form-item title="环境变量(JSON)" title-width="220rpx" prop="envText">
            <wd-textarea
              v-model="formData.envText"
              :maxlength="500"
              auto-height
              :placeholder="`如 ${JSON.stringify({ API_KEY: 'xxx' })}`"
            />
          </wd-form-item>
          <wd-form-item title="工作目录" title-width="220rpx" prop="cwd">
            <wd-input v-model="formData.cwd" :maxlength="200" clearable placeholder="选填，如 /opt/server" />
          </wd-form-item>
        </template>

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
        <wd-form-item title="请求超时(ms)" title-width="220rpx" prop="requestTimeoutMs" center>
          <wd-input-number
            :model-value="formData.requestTimeoutMs ?? ''"
            allow-null
            :min="1000"
            :max="600000"
            :step="1000"
            :precision="0"
            input-width="200rpx"
            placeholder="默认 60000"
            @update:model-value="value => formData.requestTimeoutMs = toFiniteNumber(value) ?? null"
          />
        </wd-form-item>
        <wd-form-item title="描述" title-width="220rpx" prop="description">
          <wd-textarea v-model="formData.description" :maxlength="500" clearable placeholder="请输入描述" />
        </wd-form-item>
      </wd-cell-group>
    </wd-form>

    <!-- MCP 配置预览：按上方配置项自动生成，只读 -->
    <view class="mx-24rpx mt-24rpx rounded-12rpx bg-white p-24rpx">
      <view class="mb-12rpx text-28rpx text-[#333] font-semibold">
        MCP 配置（生成）
      </view>
      <view class="whitespace-pre-wrap break-all rounded-8rpx bg-[#f5f5f5] p-20rpx text-24rpx text-[#666] leading-36rpx font-mono">
        {{ previewConfig || 'MCP 配置预览' }}
      </view>
    </view>

    <!-- 连接测试与工具授权：按当前表单试连，不保存配置 -->
    <view class="mx-24rpx mt-24rpx rounded-12rpx bg-white p-24rpx">
      <view class="mb-12rpx text-28rpx text-[#333] font-semibold">
        连接测试与工具授权
      </view>
      <view class="flex items-center gap-16rpx">
        <wd-button
          v-if="hasAccessByCodes(['ai:mcp:update'])"
          size="small"
          variant="plain"
          icon="link"
          :loading="testing"
          @click="handleTest"
        >
          测试连接
        </wd-button>
        <text class="min-w-0 flex-1 text-22rpx text-[#999]">按当前表单（含未保存的修改）试连，不保存配置</text>
      </view>
      <!-- 测试结果 -->
      <view v-if="testResult" class="mt-20rpx rounded-8rpx p-20rpx" :class="testResult.connectable ? 'bg-[#f6ffed]' : 'bg-[#fff2f0]'">
        <view class="text-28rpx font-semibold" :class="testResult.connectable ? 'text-[#52c41a]' : 'text-[#f5222d]'">
          {{ testResult.connectable ? '连接成功' : '连接失败' }}
        </view>
        <view class="mt-8rpx text-24rpx text-[#666] leading-38rpx">
          <view>服务名称：{{ testResult.serverName }}</view>
          <view>服务版本：{{ testResult.serverVersion }}</view>
          <view>耗时：{{ formatMsDuration(testResult.elapsedMs) }} · 发现工具：{{ testResult.toolCount }} 个</view>
          <view class="whitespace-pre-wrap break-all">
            测试过程：{{ testResult.message }}
          </view>
        </view>
      </view>

      <!-- 允许的工具 -->
      <view class="mb-8rpx mt-24rpx flex items-center justify-between">
        <text class="text-28rpx text-[#333] font-semibold">
          <text v-if="!props.id" class="text-[#f5222d]">*</text>允许的工具
        </text>
        <text
          v-if="tools.length && !toolsExpired"
          class="text-24rpx text-[#1677ff]"
          @click="handleToggleAll"
        >
          {{ selectedTools.length === tools.length ? '取消全选' : '全选' }}
        </text>
      </view>
      <view
        v-if="toolsExpired"
        class="mb-12rpx rounded-8rpx bg-[#fffbe6] px-20rpx py-12rpx text-24rpx text-[#d48806] leading-36rpx"
      >
        {{ props.id ? '连接配置已修改，请重新测试连接；直接保存将清空允许的工具' : '连接配置已修改，请重新测试连接，并至少勾选一个工具' }}
      </view>
      <view class="mb-12rpx text-22rpx text-[#999] leading-32rpx">
        勾选允许 Agent 使用的工具，已选 {{ toolsExpired ? 0 : selectedTools.length }} / {{ tools.length }}{{ props.id ? '' : '；新增时至少勾选一个' }}。开启「调用前确认」后，Agent 调用该工具前需要用户在对话中确认，只对已允许的工具生效
      </view>
      <view v-if="!tools.length" class="py-40rpx">
        <wd-empty icon="content" :tip="toolsEmptyText" />
      </view>
      <wd-checkbox-group v-else v-model="selectedTools" :disabled="toolsExpired">
        <view
          v-for="(tool, index) in tools"
          :key="tool.name"
          class="mb-12rpx rounded-8rpx bg-[#f8f8f8] p-16rpx"
        >
          <wd-checkbox :name="tool.name">
            <text class="break-all text-26rpx text-[#333]">{{ index + 1 }}. {{ tool.name }}</text>
          </wd-checkbox>
          <view class="mt-6rpx break-all pl-56rpx text-22rpx text-[#999] leading-34rpx">
            {{ tool.description }}
          </view>
          <view class="mt-12rpx flex items-center justify-end gap-12rpx">
            <text class="text-22rpx text-[#666]">调用前确认</text>
            <wd-switch
              :model-value="confirmTools.includes(tool.name)"
              size="36rpx"
              :disabled="toolsExpired || !selectedTools.includes(tool.name)"
              @change="({ value }) => handleToolConfirmChange(tool.name, !!value)"
            />
          </view>
        </view>
      </wd-checkbox-group>
    </view>

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <view v-if="saveDisabled" class="mb-12rpx text-center text-22rpx text-[#f5222d]">
        请先测试连接，并至少勾选一个工具
      </view>
      <wd-button
        type="primary"
        block
        :loading="formLoading"
        :disabled="testing || saveDisabled"
        @click="handleSubmit"
      >
        保存
      </wd-button>
    </view>
  </view>
</template>
