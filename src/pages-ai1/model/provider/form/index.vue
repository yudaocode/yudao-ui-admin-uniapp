<!-- 模型供应商新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiModelProviderSaveReqVO } from '@/api/ai1/model/provider'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { createModelProvider, getModelProvider, updateModelProvider } from '@/api/ai1/model/provider'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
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

const toast = useToast()
const title = computed(() => props.id ? '编辑模型供应商' : '新增模型供应商')
const formLoading = ref(false)
const formData = ref<AiModelProviderSaveReqVO>({
  name: '',
  platform: '',
  url: '',
  apiKey: '',
  status: CommonStatusEnum.ENABLE,
  remark: '',
  avatar: '',
})
const headerList = ref<{ key: string, value: string }[]>([])
const formSchema = createFormSchema({
  name: [{ required: true, message: '模型供应商不能为空' }],
  platform: [{ required: true, message: '所属平台不能为空' }],
  apiKey: [{ required: () => !props.id, message: 'API 密钥不能为空' }], // 修改时留空表示保持原密钥
  status: [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/model/provider/index')
}

/** 加载详情 */
async function getDetail() {
  if (props.id == null) return
  const id = parseId(props.id)
  if (!id) return handleBack()
  const data = await getModelProvider(id)
  // 仅完整的 ${ENV} 占位符回填，脱敏值和带默认值的占位符均不回填
  const apiKey = /^\$\{[a-z_][\w.-]*\}$/i.test(data.apiKey || '') ? data.apiKey : ''
  formData.value = { ...data, apiKey }
  headerList.value = Object.entries(data.headers || {}).map(([key, value]) => ({ key, value: value as string }))
}

/** 提交表单 */
async function handleSubmit() {
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  // 校验 Header
  const headers = headerList.value
    .map(item => ({ key: String(item.key ?? '').trim(), value: item.value }))
    .filter(item => item.key || item.value)
  if (headers.some(item => !item.key)) {
    toast.warning('Header 名称不能为空')
    return
  }
  const names = headers.map(item => item.key.toLowerCase())
  if (new Set(names).size !== names.length) {
    toast.warning('Header 名称不能重复（不区分大小写）')
    return
  }

  formLoading.value = true
  try {
    // 传空对象，确保能清空 Header；密钥留空时不提交
    const data: AiModelProviderSaveReqVO = {
      ...formData.value,
      apiKey: formData.value.apiKey || undefined,
      headers: Object.fromEntries(headers.map(({ key, value }) => [key, value])),
    }
    if (props.id) {
      await updateModelProvider(data)
      toast.success('修改成功')
    } else {
      await createModelProvider(data)
      toast.success('新增成功')
    }
    uni.$emit('ai1:model-provider:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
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
            label-width="200rpx"
            prop="platform"
            :dict-type="DICT_TYPE.AI_PLATFORM"
            dict-kind="str"
            placeholder="请选择平台"
          />
          <wd-form-item title="模型供应商" title-width="200rpx" prop="name">
            <wd-input v-model="formData.name" clearable :maxlength="50" placeholder="请输入模型供应商" />
          </wd-form-item>
          <wd-form-item title="头像" title-width="200rpx" prop="avatar">
            <yd-upload-img v-model="formData.avatar" />
          </wd-form-item>
          <wd-form-item title="接口地址" title-width="200rpx" prop="url">
            <wd-input v-model="formData.url" clearable :maxlength="200" placeholder="选填，如 https://api.deepseek.com/v1" />
          </wd-form-item>
          <wd-form-item title="API 密钥" title-width="200rpx" prop="apiKey">
            <wd-input
              v-model="formData.apiKey"
              show-password
              clearable
              :maxlength="200"
              :placeholder="props.id ? '留空则保持原密钥不变' : '请输入 API 密钥'"
            />
          </wd-form-item>
          <view class="px-32rpx pb-16rpx text-22rpx text-[#999] leading-36rpx">
            {{ props.id ? '留空则保持原密钥不变；' : '' }}可填写明文密钥，或 ${OPENAI_API_KEY} 这样的环境变量；${NAME} 只读取服务器的操作系统环境变量，不读取配置文件中的其它配置
          </view>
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
          <wd-form-item title="备注" title-width="200rpx" prop="remark">
            <wd-textarea v-model="formData.remark" :maxlength="255" placeholder="请输入备注" clearable />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>

      <!-- 请求 Header -->
      <view class="mx-24rpx mt-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
        <view class="text-28rpx text-[#333] font-semibold">
          请求 Header
        </view>
        <view class="mt-8rpx text-22rpx text-[#999] leading-36rpx">
          值中可使用 {session} 占位符，发起请求时自动替换为当前会话编号，例如 x-opencode-session: {session}
        </view>
        <view
          v-for="(header, index) in headerList"
          :key="index"
          class="mt-16rpx flex items-center gap-12rpx rounded-12rpx bg-[#f7f8fa] p-12rpx"
        >
          <view class="min-w-0 flex-1">
            <wd-input v-model="header.key" placeholder="Header 名称" />
            <wd-input v-model="header.value" class="mt-8rpx" placeholder="Header 值" />
          </view>
          <wd-icon name="delete" size="40rpx" color="#f5222d" @click="headerList.splice(index, 1)" />
        </view>
        <view class="mt-16rpx">
          <wd-button size="small" variant="plain" @click="headerList.push({ key: '', value: '' })">
            添加 Header
          </wd-button>
        </view>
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
