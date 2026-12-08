<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="从供应商导入模型"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 按模型标识过滤 -->
    <wd-search v-model="keyword" placeholder="请输入模型标识" hide-cancel />

    <!-- 远程模型列表 -->
    <view class="p-24rpx pb-180rpx">
      <view v-if="loading" class="py-80rpx text-center text-26rpx text-[#999]">
        远程模型拉取中
      </view>
      <view v-else-if="filteredList.length === 0" class="py-80rpx text-center text-26rpx text-[#999]">
        {{ list.length === 0 ? '远程暂未返回可用模型' : '没有匹配的模型' }}
      </view>
      <wd-checkbox-group v-else v-model="checkedModels">
        <view
          v-for="item in filteredList"
          :key="item.model"
          class="mb-16rpx rounded-12rpx bg-white px-24rpx py-20rpx shadow-sm"
        >
          <view class="flex items-center justify-between gap-16rpx">
            <wd-checkbox :name="item.model" :disabled="item.imported">
              <text class="break-all text-28rpx text-[#333]">{{ item.model }}</text>
            </wd-checkbox>
            <wd-tag v-if="item.imported" type="default">
              已导入
            </wd-tag>
          </view>
          <!-- 勾选后可更正上下文窗口、输出上限：按供应商返回的元数据预填，导入时两项都必须填写 -->
          <view v-if="checkedModels.includes(item.model)" class="mt-16rpx flex flex-col gap-12rpx text-24rpx text-[#666]">
            <view class="flex items-center justify-between gap-16rpx">
              <text>上下文窗口</text>
              <wd-input-number :model-value="item.contextTokens ?? ''" allow-null :min="1" :precision="0" placeholder="必填" @update:model-value="value => item.contextTokens = toFiniteNumber(value)" />
            </view>
            <view class="flex items-center justify-between gap-16rpx">
              <text>输出 Token 上限</text>
              <wd-input-number :model-value="item.maxOutputTokens ?? ''" allow-null :min="1" :precision="0" placeholder="必填" @update:model-value="value => item.maxOutputTokens = toFiniteNumber(value)" />
            </view>
          </view>
        </view>
      </wd-checkbox-group>
    </view>

    <!-- 底部导入按钮 -->
    <view class="yd-detail-footer">
      <wd-button
        type="primary"
        block
        :loading="submitLoading"
        :disabled="checkedModels.length === 0"
        @click="handleSubmit"
      >
        导入（{{ checkedModels.length }}）
      </wd-button>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { AiModelProviderImportModelsReqVO, AiModelProviderRemoteModelRespVO } from '@/api/ai1/model/provider'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'
import { getImportedModelList, getRemoteModelList, importModelList } from '@/api/ai1/model/provider'
import { delay, navigateBackPlus } from '@/utils'
import { toFiniteNumber } from '@/utils/format'
import { parseId } from '@/utils/id'

const props = defineProps<{
  providerId?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

/** 远程模型 */
interface RemoteModel extends AiModelProviderRemoteModelRespVO {
  imported: boolean // 是否已导入
}

const toast = useToast()
const providerId = parseId(props.providerId) // 模型供应商编号：超出安全整数时保留原字符串
const loading = ref(false) // 列表加载状态
const submitLoading = ref(false) // 导入提交状态
const list = ref<RemoteModel[]>([]) // 远程模型列表
const keyword = ref('') // 搜索关键词
const checkedModels = ref<string[]>([]) // 已勾选的模型标识
const filteredList = computed(() => { // 按模型标识过滤后的列表
  const value = keyword.value.trim().toLowerCase()
  return value ? list.value.filter(item => item.model.toLowerCase().includes(value)) : list.value
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/model/model/index')
}

/** 加载远程模型，并标记已导入的模型 */
async function getList() {
  if (!providerId) {
    return
  }
  loading.value = true
  try {
    const [models, imported] = await Promise.all([
      getRemoteModelList(providerId),
      getImportedModelList(providerId), // 该供应商已有的模型，含已停用的，用于标记已导入
    ])
    // 与后端导入时的判重一致：两边都去掉首尾空白再比较
    const importedSet = new Set(imported.map(model => model.trim()))
    list.value = models.map(item => ({ ...item, imported: importedSet.has(item.model.trim()) }))
  } finally {
    loading.value = false
  }
}

/** 提交导入 */
async function handleSubmit() {
  if (!providerId) {
    return
  }
  if (checkedModels.value.length === 0) {
    toast.warning('请选择要导入的模型')
    return
  }
  // 后端要求每个模型都带上下文窗口、输出 Token 上限，只提交勾选的模型
  const models: AiModelProviderImportModelsReqVO['models'] = []
  for (const item of list.value.filter(row => checkedModels.value.includes(row.model))) {
    if (!item.contextTokens || !item.maxOutputTokens) {
      toast.warning(`请填写模型「${item.model}」的上下文窗口、输出 Token 上限`)
      return
    }
    models.push({ model: item.model, contextTokens: item.contextTokens, maxOutputTokens: item.maxOutputTokens })
  }
  submitLoading.value = true
  try {
    const count = await importModelList({ providerId, models })
    toast.success(`成功导入 ${count} 个模型`)
    uni.$emit('ai1:model:reload')
    delay(handleBack)
  } finally {
    submitLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getList()
})
</script>
