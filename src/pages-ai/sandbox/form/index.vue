<!-- 沙箱配置新增和编辑表单：Docker、本机 Runner（宿主机执行）与远程 Runner（SSH），执行后端创建后不能修改 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiSandboxBackendConfig, AiSandboxConfigSaveReqVO, AiSandboxConfigTestRespVO } from '@/api/ai/sandbox'

import { computed, onMounted, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createSandboxConfig, getSandboxConfig, testSandboxConfig, updateSandboxConfig } from '@/api/ai/sandbox'
import UserFormPicker from '@/components/system-select/user-form-picker.vue'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { AiSandboxBackendTypeEnum, AiSandboxSshAuthTypeEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { toFiniteNumber } from '@/utils/number'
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

const COMMAND_PATTERN = /^[\w.+-]{1,64}$/ // 允许的命令名
const COMMAND_MAX_COUNT = 50 // 允许的命令数量上限

/** 创建默认的后端参数 */
function createBackendConfig(): AiSandboxBackendConfig {
  return {
    image: undefined,
    cpus: undefined,
    memoryMb: undefined,
    pidsLimit: undefined,
    networkEnabled: false,
    host: undefined,
    port: 22,
    username: undefined,
    authType: AiSandboxSshAuthTypeEnum.PASSWORD,
    password: undefined,
    privateKey: undefined,
    hostKeyFingerprint: undefined,
  }
}

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}沙箱配置`)
const formLoading = ref(false)
const formData = ref<AiSandboxConfigSaveReqVO & { backendConfig: AiSandboxBackendConfig }>({
  id: undefined,
  name: '',
  backendType: AiSandboxBackendTypeEnum.DOCKER,
  workspaceRoot: undefined,
  idleTimeoutSeconds: 1200,
  reuseEnabled: false,
  backendConfig: createBackendConfig(),
  userIds: [],
  status: CommonStatusEnum.DISABLE, // 新增默认关闭：选择可用用户、测试通过后再开启
  shellEnabled: true,
  readEnabled: true,
  writeEnabled: true,
  allowedShellCommands: [],
})
const isDocker = computed(() => formData.value.backendType === AiSandboxBackendTypeEnum.DOCKER)
const isRemote = computed(() => formData.value.backendType === AiSandboxBackendTypeEnum.RUNNER_REMOTE)
const isPasswordAuth = computed(() => formData.value.backendConfig.authType === AiSandboxSshAuthTypeEnum.PASSWORD)
const formSchema = createFormSchema({
  'name': [{ required: true, message: '配置名称不能为空' }],
  'backendType': [{ required: true, message: '执行后端不能为空' }],
  'backendConfig.image': [{ required: () => isDocker.value, message: '容器镜像不能为空' }],
  'backendConfig.host': [
    { required: () => isRemote.value, message: '远程主机不能为空' },
    { pattern: /^\s*[\w.:-]+\s*$/, message: '远程主机只能是主机名或 IP' },
  ],
  'backendConfig.port': [{ required: () => isRemote.value, message: 'SSH 端口不能为空' }],
  'backendConfig.username': [{ required: () => isRemote.value, message: 'SSH 用户名不能为空' }],
  'backendConfig.authType': [{ required: () => isRemote.value, message: '认证方式不能为空' }],
  'backendConfig.password': [{ required: () => isRemote.value && isPasswordAuth.value, message: 'SSH 口令不能为空' }],
  'backendConfig.privateKey': [{ required: () => isRemote.value && !isPasswordAuth.value, message: 'SSH 私钥不能为空' }],
  'backendConfig.hostKeyFingerprint': [
    { required: () => isRemote.value, message: '主机指纹不能为空' },
    { pattern: /^\s*SHA256:[A-Z0-9+/]{43}=?\s*$/i, message: '主机指纹应为 SHA256: 开头的 OpenSSH 指纹' },
  ],
  'workspaceRoot': [
    { required: true, message: '工作目录根不能为空' },
    // 绝对路径：Linux、macOS 以 / 开头；Runner 部署在 Windows 时为盘符或 UNC 路径
    { validator: value => /^(?:\/|[A-Z]:[\\/]|\\\\)/i.test(String(value).trim()) || '工作目录根必须是绝对路径' },
  ],
  'idleTimeoutSeconds': [{ required: () => isDocker.value, message: '闲置回收时间不能为空' }],
  'userIds': [{
    required: () => formData.value.status === CommonStatusEnum.ENABLE,
    message: '开启前请至少选择一个可用用户',
  }],
  'status': [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()
const commandInput = ref('') // 待添加的命令名
const testing = ref(false) // 测试中
const testResult = ref<AiSandboxConfigTestRespVO>() // 测试结果
let testSeq = 0 // 测试序号：配置修改后丢弃进行中的测试结果
let loadedCredential: { password?: string, privateKey?: string } | undefined // 编辑时回显的口令、私钥

/** 配置修改后，旧测试结果不再适用：清掉结果并丢弃进行中的测试 */
watch(formData, () => {
  testResult.value = undefined
  if (testing.value) {
    testSeq++
    testing.value = false
  }
}, { deep: true })

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/sandbox/index')
}

/** 去掉值为 null 的项：未保存的项（如端口、认证方式、允许外网）保留表单默认值 */
function omitNull<T extends object>(value?: T | null): Partial<T> {
  return Object.fromEntries(Object.entries(value ?? {}).filter(([, item]) => item != null)) as Partial<T>
}

/** 加载详情：不存在或加载失败时返回列表，避免按空编号误新建 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  formLoading.value = true
  try {
    const data = await getSandboxConfig(id)
    if (!data) {
      toast.warning('沙箱配置不存在或已被删除')
      delay(handleBack)
      return
    }
    formData.value = {
      ...formData.value,
      ...omitNull(data),
      backendConfig: { ...createBackendConfig(), ...omitNull(data.backendConfig) },
      userIds: data.userIds ?? [],
      allowedShellCommands: data.allowedShellCommands ?? [],
    }
    loadedCredential = {
      password: data.backendConfig?.password,
      privateKey: data.backendConfig?.privateKey,
    }
  } catch {
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 编辑时详情还没加载成功：不能测试、保存 */
function isDetailMissing() {
  return !!props.id && !formData.value.id
}

/** 用户修改主机、端口、用户名、认证方式或主机指纹时，清掉仍是回显值的口令、私钥，避免旧凭据提交到新目标 */
function clearLoadedCredential() {
  if (!loadedCredential) {
    return
  }
  const config = formData.value.backendConfig
  if (config.password === loadedCredential.password) {
    config.password = undefined
  }
  if (config.privateKey === loadedCredential.privateKey) {
    config.privateKey = undefined
  }
  loadedCredential = undefined
}

/** 切换执行后端：只在新增时可用 */
function handleBackendTypeChange({ value }: { value: unknown }) {
  formData.value.backendType = value as number
  formRef.value?.reset()
}

/** 切换认证方式 */
function handleAuthTypeChange({ value }: { value: unknown }) {
  formData.value.backendConfig.authType = value as string
  clearLoadedCredential()
}

/** 添加允许的命令：支持一次输入多个，以逗号、空白分隔 */
function handleCommandAdd() {
  const values = commandInput.value.split(/[\s,，]+/).map(item => item.trim()).filter(Boolean)
  if (values.length === 0) {
    return
  }
  const invalid = values.find(item => !COMMAND_PATTERN.test(item))
  if (invalid) {
    toast.warning(`「${invalid}」不是命令名：只能由字母、数字、点、下划线、加号、减号组成`)
    return
  }
  const commands = Array.from(new Set([...(formData.value.allowedShellCommands || []), ...values]))
  if (commands.length > COMMAND_MAX_COUNT) {
    toast.warning(`允许的命令最多 ${COMMAND_MAX_COUNT} 个`)
    return
  }
  formData.value.allowedShellCommands = commands
  commandInput.value = ''
}

/** 移除允许的命令 */
function handleCommandRemove(command: string) {
  formData.value.allowedShellCommands = (formData.value.allowedShellCommands || []).filter(item => item !== command)
}

/** 按执行后端组装请求：只带该后端的参数；口令、私钥只带当前认证方式的一项，留空不带 */
function buildRequestData(): AiSandboxConfigSaveReqVO {
  const { backendConfig: config, ...data } = formData.value
  if (isDocker.value) {
    const { image, cpus, memoryMb, pidsLimit, networkEnabled } = config
    return {
      ...data,
      backendConfig: { image, cpus, memoryMb, pidsLimit, networkEnabled },
    }
  }
  if (isRemote.value) {
    return {
      ...data,
      backendConfig: {
        host: config.host?.trim(),
        port: config.port,
        username: config.username?.trim(),
        authType: config.authType,
        password: isPasswordAuth.value ? config.password || undefined : undefined,
        privateKey: isPasswordAuth.value ? undefined : config.privateKey || undefined,
        hostKeyFingerprint: config.hostKeyFingerprint?.trim(),
      },
    }
  }
  return data
}

/** 测试：按表单校验工作目录根可写；Docker 验证镜像可启动、/workspace 可读写，本机 Runner 验证宿主 Shell 可执行，远程 Runner 验证 SSH 连接与 SFTP 读写；不保存 */
async function handleTest() {
  if (isDetailMissing()) {
    return
  }
  const fields = ['name', 'backendType', 'workspaceRoot']
  if (isDocker.value) {
    fields.push('backendConfig.image', 'idleTimeoutSeconds')
  } else if (isRemote.value) {
    fields.push(
      'backendConfig.host',
      'backendConfig.port',
      'backendConfig.username',
      'backendConfig.authType',
      isPasswordAuth.value ? 'backendConfig.password' : 'backendConfig.privateKey',
      'backendConfig.hostKeyFingerprint',
    )
  }
  const { valid } = await formRef.value!.validate(fields)
  if (!valid) {
    return
  }
  const seq = ++testSeq
  testing.value = true
  testResult.value = undefined
  try {
    const result = await testSandboxConfig(buildRequestData())
    if (seq === testSeq) {
      testResult.value = result
    }
  } finally {
    if (seq === testSeq) {
      testing.value = false
    }
  }
}

/** 提交表单 */
async function handleSubmit() {
  if (isDetailMissing()) {
    return
  }
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    const data = buildRequestData()
    // 关闭命令执行时不保留命令限制
    if (!data.shellEnabled) {
      data.allowedShellCommands = []
    }
    if (formData.value.id) {
      await updateSandboxConfig(data)
      toast.success('修改成功')
    } else {
      await createSandboxConfig(data)
      toast.success('新增成功')
    }
    uni.$emit('ai1:sandbox:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container pb-240rpx">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单区域 -->
    <wd-form ref="formRef" :model="formData" :schema="formSchema">
      <wd-cell-group border>
        <wd-form-item title="配置名称" title-width="220rpx" prop="name">
          <wd-input v-model="formData.name" :maxlength="64" clearable placeholder="例如：Python 沙箱" />
        </wd-form-item>
        <wd-form-item title="执行后端" title-width="220rpx" prop="backendType">
          <wd-radio-group
            :model-value="formData.backendType"
            type="button"
            :disabled="!!props.id"
            @change="handleBackendTypeChange"
          >
            <wd-radio v-for="dict in getIntDictOptions(DICT_TYPE.AI_SANDBOX_BACKEND_TYPE)" :key="dict.value" :value="dict.value">
              {{ dict.label }}
            </wd-radio>
          </wd-radio-group>
          <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
            创建后不能修改。本机、远程 Runner 直接在主机上执行命令，不做容器隔离，只授权给受信用户
          </view>
        </wd-form-item>
        <wd-form-item v-if="isDocker" title="容器镜像" title-width="220rpx" prop="backendConfig.image">
          <wd-input v-model="formData.backendConfig.image" :maxlength="255" clearable placeholder="例如：python:3.12-slim" />
        </wd-form-item>

        <!-- 远程 Runner：SSH 连接 -->
        <template v-if="isRemote">
          <wd-form-item title="远程主机" title-width="220rpx" prop="backendConfig.host">
            <wd-input
              v-model="formData.backendConfig.host"
              :maxlength="255"
              clearable
              placeholder="Linux 或 Windows 主机的域名或 IP"
              @input="clearLoadedCredential"
            />
          </wd-form-item>
          <wd-form-item title="SSH 端口" title-width="220rpx" prop="backendConfig.port">
            <wd-input-number
              v-model="formData.backendConfig.port"
              :min="1"
              :max="65535"
              :precision="0"
              @change="clearLoadedCredential"
            />
          </wd-form-item>
          <wd-form-item title="用户名" title-width="220rpx" prop="backendConfig.username">
            <wd-input
              v-model="formData.backendConfig.username"
              :maxlength="64"
              clearable
              placeholder="建议使用专用的非 root、非管理员用户"
              @input="clearLoadedCredential"
            />
          </wd-form-item>
          <wd-form-item title="认证方式" title-width="220rpx" prop="backendConfig.authType">
            <wd-radio-group :model-value="formData.backendConfig.authType" type="button" @change="handleAuthTypeChange">
              <wd-radio :value="AiSandboxSshAuthTypeEnum.PASSWORD">
                口令
              </wd-radio>
              <wd-radio :value="AiSandboxSshAuthTypeEnum.PRIVATE_KEY">
                私钥
              </wd-radio>
            </wd-radio-group>
          </wd-form-item>
          <wd-form-item v-if="isPasswordAuth" title="口令" title-width="220rpx" prop="backendConfig.password">
            <wd-input v-model="formData.backendConfig.password" :maxlength="256" show-password clearable placeholder="请输入 SSH 口令" />
          </wd-form-item>
          <wd-form-item v-else title="私钥" title-width="220rpx" prop="backendConfig.privateKey">
            <wd-textarea
              v-model="formData.backendConfig.privateKey"
              :maxlength="16384"
              auto-height
              placeholder="粘贴无口令保护的私钥，以 -----BEGIN 开头的完整内容"
            />
          </wd-form-item>
          <wd-form-item title="主机指纹" title-width="220rpx" prop="backendConfig.hostKeyFingerprint">
            <wd-input
              v-model="formData.backendConfig.hostKeyFingerprint"
              :maxlength="64"
              clearable
              placeholder="SHA256: 开头的指纹"
              @input="clearLoadedCredential"
            />
            <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
              连接时校验远程主机的公钥，不一致即拒绝连接。可在远程主机执行 ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub（Windows 为 C:\ProgramData\ssh\ssh_host_ed25519_key.pub）获取。系统自动识别：Linux 用 bash，Windows 需 OpenSSH 服务端与 PowerShell 5.1
            </view>
          </wd-form-item>
        </template>

        <wd-form-item title="工作目录根" title-width="220rpx" prop="workspaceRoot">
          <wd-input v-model="formData.workspaceRoot" :maxlength="512" clearable placeholder="例如：/data/ai1-sandbox/dev" />
          <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
            部署配置的工作目录基准下直属的目录
          </view>
        </wd-form-item>

        <!-- Docker：回收、复用与资源限制 -->
        <template v-if="isDocker">
          <wd-form-item title="闲置回收（秒）" title-width="220rpx" prop="idleTimeoutSeconds">
            <wd-input-number v-model="formData.idleTimeoutSeconds" :min="1" :step="60" />
          </wd-form-item>
          <wd-form-item title="复用容器" title-width="220rpx" prop="reuseEnabled" center>
            <wd-switch v-model="formData.reuseEnabled" />
            <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
              同一用户在同一 Agent 下的会话共用容器，会话之间不隔离，命令可以访问彼此的目录与进程
            </view>
          </wd-form-item>
          <wd-form-item title="CPU 上限" title-width="220rpx" prop="backendConfig.cpus">
            <wd-input-number
              :model-value="formData.backendConfig.cpus ?? ''"
              :min="0.1"
              :max="64"
              :step="0.5"
              :precision="1"
              allow-null
              placeholder="默认 1"
              @update:model-value="value => formData.backendConfig.cpus = toFiniteNumber(value)"
            />
          </wd-form-item>
          <wd-form-item title="内存上限（MB）" title-width="220rpx" prop="backendConfig.memoryMb">
            <wd-input-number
              :model-value="formData.backendConfig.memoryMb ?? ''"
              :min="64"
              :max="262144"
              :step="256"
              :precision="0"
              allow-null
              placeholder="默认 1024"
              @update:model-value="value => formData.backendConfig.memoryMb = toFiniteNumber(value)"
            />
          </wd-form-item>
          <wd-form-item title="进程数上限" title-width="220rpx" prop="backendConfig.pidsLimit">
            <wd-input-number
              :model-value="formData.backendConfig.pidsLimit ?? ''"
              :min="16"
              :max="65536"
              :step="16"
              :precision="0"
              allow-null
              placeholder="默认 256"
              @update:model-value="value => formData.backendConfig.pidsLimit = toFiniteNumber(value)"
            />
          </wd-form-item>
          <wd-form-item title="允许外网" title-width="220rpx" prop="backendConfig.networkEnabled" center>
            <wd-switch v-model="formData.backendConfig.networkEnabled" />
          </wd-form-item>
        </template>

        <!-- 提供的工具 -->
        <wd-form-item title="命令执行" title-width="220rpx" prop="shellEnabled" center>
          <wd-switch v-model="formData.shellEnabled" />
        </wd-form-item>
        <wd-form-item title="文件读取" title-width="220rpx" prop="readEnabled" center>
          <wd-switch v-model="formData.readEnabled" />
        </wd-form-item>
        <wd-form-item title="文件写入" title-width="220rpx" prop="writeEnabled" center>
          <wd-switch v-model="formData.writeEnabled" />
        </wd-form-item>
        <wd-form-item v-if="formData.shellEnabled" title="允许的命令" title-width="220rpx" prop="allowedShellCommands">
          <view class="w-full">
            <view class="flex items-center gap-12rpx">
              <wd-input
                v-model="commandInput"
                class="min-w-0 flex-1"
                :maxlength="64"
                clearable
                placeholder="输入命令名后添加；为空不限制"
                @confirm="handleCommandAdd"
              />
              <wd-button size="small" variant="plain" @click="handleCommandAdd">
                添加
              </wd-button>
            </view>
            <view v-if="formData.allowedShellCommands?.length" class="mt-12rpx flex flex-wrap gap-12rpx">
              <wd-tag
                v-for="command in formData.allowedShellCommands"
                :key="command"
                closable
                variant="light"
                @close="handleCommandRemove(command)"
              >
                {{ command }}
              </wd-tag>
            </view>
            <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
              这只是对模型的约束，不是安全边界：加入 bash、sh、env、xargs 这类可以再执行其它命令的程序，等于不限制
            </view>
          </view>
        </wd-form-item>

        <UserFormPicker
          v-model="formData.userIds"
          type="checkbox"
          label="可用用户"
          label-width="220rpx"
          prop="userIds"
          placeholder="为空表示不授权任何用户"
        />
        <wd-form-item title="状态" title-width="220rpx" prop="status" center>
          <wd-switch
            v-model="formData.status"
            :active-value="CommonStatusEnum.ENABLE"
            :inactive-value="CommonStatusEnum.DISABLE"
          />
        </wd-form-item>
      </wd-cell-group>
    </wd-form>

    <!-- 测试结果 -->
    <view
      v-if="testResult"
      class="mx-24rpx mt-24rpx rounded-12rpx px-20rpx py-16rpx text-24rpx leading-38rpx"
      :class="testResult.success ? 'bg-[#f6ffed] text-[#52c41a]' : 'bg-[#fff1f0] text-[#f5222d]'"
    >
      <view class="font-semibold">
        {{ testResult.success ? '测试通过' : '测试未通过' }}
      </view>
      <view class="mt-4rpx break-all">
        {{ testResult.message }}（耗时 {{ testResult.elapsedMs }} ms）
      </view>
    </view>

    <!-- 底部按钮：测试、保存 -->
    <view class="yd-detail-footer">
      <view class="flex gap-24rpx">
        <wd-button class="flex-1" variant="plain" :loading="testing" :disabled="formLoading" @click="handleTest">
          测试
        </wd-button>
        <wd-button class="flex-1" type="primary" :loading="formLoading" :disabled="testing" @click="handleSubmit">
          保存
        </wd-button>
      </view>
    </view>
  </view>
</template>
