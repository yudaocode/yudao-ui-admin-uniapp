<script lang="ts" setup>
import type { AiAgentA2aConfig } from '@/api/ai1/agent'

import { computed, ref } from 'vue'

import { getIntDictOptions } from '@/hooks/useDict'
import { AiA2aTypeEnum, DICT_TYPE } from '@/utils/constants'

import AgentKeyValueEditor from './agent-key-value-editor.vue'

const RELATIVE_CARD_PATH_DEFAULT = '/.well-known/agent-card.json' // 默认的 Agent Card 路径
const NACOS_PROPERTY_NAMES = [
  'serverAddr',
  'namespace',
  'username',
  'password',
  'accessKey',
  'secretKey',
  'endpoint',
  'endpointPort',
  'contextPath',
  'clusterName',
] // 允许填写的 Nacos 连接参数，参见后端 AiA2aUtils

const config = defineModel<AiAgentA2aConfig>({ required: true }) // 连接配置
const nacos = computed(() => config.value.type === AiA2aTypeEnum.NACOS)
const headersRef = ref<InstanceType<typeof AgentKeyValueEditor>>()
const nacosRef = ref<InstanceType<typeof AgentKeyValueEditor>>()

/** 校验键值：名称由编辑器按行校验，值不能为空 */
function validateEntries(editor: InstanceType<typeof AgentKeyValueEditor> | undefined, value: Record<string, string> | undefined, valueMessage: string) {
  const error = editor?.validate()
  if (error) {
    return error
  }
  return Object.values(value ?? {}).some(item => !item?.trim()) ? valueMessage : undefined
}

/** 校验连接配置；返回第一个错误，没有错误时返回 undefined */
function validate(): string | undefined {
  const data = config.value
  if (data.type == null) {
    return '连接方式不能为空'
  }
  if (!data.agentName?.trim()) {
    return 'Agent 名称不能为空'
  }
  if (nacos.value) {
    if (!data.nacosProperties?.serverAddr?.trim()) {
      return '请添加 serverAddr 并填写 Nacos 的地址'
    }
    return validateEntries(nacosRef.value, data.nacosProperties, '连接参数的值不能为空，请填写或删除这一行')
  }
  if (!data.baseUrl?.trim()) {
    return '服务地址不能为空'
  }
  if (!/^https?:\/\/[^\s?#@]+$/i.test(data.baseUrl)) {
    return '服务地址请输入 http / https 地址，不带查询参数'
  }
  if (data.relativeCardPath && !/^\/\S*$/.test(data.relativeCardPath)) {
    return 'Agent Card 路径必须以 / 开头'
  }
  return validateEntries(headersRef.value, data.authHeaders, '请求头的值不能为空，请填写或删除这一行')
}

/** 供编排台保存前校验 */
defineExpose({ validate })
</script>

<template>
  <!-- 远端 A2A 连接配置：连接方式、Agent 名称；Well-Known 地址填服务地址、Card 路径、鉴权请求头，Nacos 注册中心填连接参数 -->
  <view>
    <view class="mx-24rpx mb-16rpx rounded-8rpx bg-[#e6f4ff] px-20rpx py-16rpx text-24rpx text-[#1677ff] leading-36rpx">
      只作为 A2A 客户端调用对方的智能体：提问转发给远端，上下文由远端按会话维护
    </view>
    <wd-cell-group border>
      <wd-form-item title="连接方式" title-width="200rpx" required>
        <wd-radio-group v-model="config.type" type="button">
          <wd-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_A2A_TYPE)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </wd-radio>
        </wd-radio-group>
        <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
          {{ nacos ? '按 Agent 名称从 Nacos 读取 Agent Card；后端需引入 Nacos 的按需依赖' : '按「服务地址 + Agent Card 路径」读取 Agent Card' }}
        </view>
      </wd-form-item>
      <wd-form-item title="Agent 名称" title-width="200rpx" required>
        <wd-input
          v-model="config.agentName"
          :maxlength="64"
          clearable
          :placeholder="nacos ? '在 Nacos 里注册的 Agent 名称' : '远端 Agent 的名称，用于展示'"
        />
      </wd-form-item>

      <!-- Well-Known 地址 -->
      <template v-if="!nacos">
        <wd-form-item title="服务地址" title-width="200rpx" required>
          <wd-input v-model="config.baseUrl" :maxlength="500" clearable placeholder="https://agent.example.com" />
        </wd-form-item>
        <wd-form-item title="Card 路径" title-width="200rpx">
          <wd-input v-model="config.relativeCardPath" :maxlength="200" clearable :placeholder="RELATIVE_CARD_PATH_DEFAULT" />
          <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
            默认 {{ RELATIVE_CARD_PATH_DEFAULT }}，最终地址 = 服务地址 + 路径
          </view>
        </wd-form-item>
        <wd-form-item title="鉴权请求头" title-width="200rpx">
          <AgentKeyValueEditor
            ref="headersRef"
            v-model="config.authHeaders"
            :secret-keys="['*']"
            key-placeholder="名称，例如 Authorization"
            value-placeholder="值，例如 Bearer xxx"
            add-text="添加请求头"
          />
          <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
            读取 Agent Card、发送消息时都会带上
          </view>
        </wd-form-item>
      </template>

      <!-- Nacos 注册中心 -->
      <wd-form-item v-else title="连接参数" title-width="200rpx" required>
        <AgentKeyValueEditor
          ref="nacosRef"
          v-model="config.nacosProperties"
          :key-options="NACOS_PROPERTY_NAMES"
          :secret-keys="['password', 'secretKey']"
          key-placeholder="请选择参数"
          add-text="添加参数"
        />
        <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
          serverAddr 必填，例如 127.0.0.1:8848
        </view>
      </wd-form-item>
    </wd-cell-group>
  </view>
</template>
