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
          class="mb-16rpx flex items-center justify-between gap-16rpx rounded-12rpx bg-white px-24rpx py-20rpx shadow-sm"
        >
          <wd-checkbox :name="item.model" :disabled="item.imported">
            <text class="break-all text-28rpx text-[#333]">{{ item.model }}</text>
          </wd-checkbox>
          <wd-tag v-if="item.imported" type="default">
            已导入
          </wd-tag>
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
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'
import { getModelSimpleList } from '@/api/ai1/model/model'
import { getRemoteModelList, importModelList } from '@/api/ai1/model/provider'
import { delay, navigateBackPlus } from '@/utils'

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
interface RemoteModel {
  model: string // 模型标识
  imported: boolean // 是否已导入
}

const toast = useToast()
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
  if (!props.providerId) {
    return
  }
  const providerId = Number(props.providerId)
  loading.value = true
  try {
    const [models, imported] = await Promise.all([
      getRemoteModelList(providerId),
      getModelSimpleList(), // 已启用的模型，用于标记已导入
    ])
    const importedSet = new Set(imported.filter(item => item.providerId === providerId).map(item => item.model))
    list.value = models.map(model => ({ model, imported: importedSet.has(model) }))
  } finally {
    loading.value = false
  }
}

/** 提交导入 */
async function handleSubmit() {
  if (checkedModels.value.length === 0) {
    toast.warning('请选择要导入的模型')
    return
  }
  submitLoading.value = true
  try {
    const count = await importModelList({
      providerId: Number(props.providerId),
      models: checkedModels.value,
    })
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
