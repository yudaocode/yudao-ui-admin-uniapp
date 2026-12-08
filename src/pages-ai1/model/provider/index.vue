<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="模型供应商"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件：按名称、平台本地过滤 -->
    <wd-search v-model="keyword" placeholder="搜索供应商" hide-cancel />

    <!-- 供应商列表 -->
    <view class="p-24rpx pb-160rpx">
      <view v-if="loading && list.length === 0" class="py-80rpx text-center text-26rpx text-[#999]">
        模型供应商加载中
      </view>
      <view v-else-if="filteredList.length === 0" class="py-80rpx text-center text-26rpx text-[#999]">
        {{ list.length === 0 ? '暂无模型供应商' : '没有匹配的供应商' }}
      </view>
      <view
        v-for="item in filteredList"
        :key="item.id"
        class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
      >
        <view class="flex items-center gap-20rpx">
          <wd-img v-if="item.avatar" :src="item.avatar" width="72rpx" height="72rpx" radius="12rpx" mode="aspectFit" />
          <view v-else class="h-72rpx w-72rpx flex shrink-0 items-center justify-center rounded-12rpx bg-[#f0f5ff] text-30rpx text-[#1677ff]">
            {{ item.name?.charAt(0) }}
          </view>
          <view class="min-w-0 flex-1">
            <view class="truncate text-30rpx text-[#333] font-semibold">
              {{ item.name }}
            </view>
            <view class="mt-6rpx text-24rpx text-[#999]">
              {{ getDictLabel(DICT_TYPE.AI_PLATFORM, item.platform) || item.platform }}
            </view>
          </view>
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
        </view>
        <!-- 操作 -->
        <view class="mt-16rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx">
          <wd-button v-if="hasAccessByCodes(['ai1:model-provider:update'])" size="small" variant="plain" @click="handleEdit(item)">
            编辑
          </wd-button>
          <wd-button v-if="hasAccessByCodes(['ai1:model-provider:update'])" size="small" variant="plain" @click="handleTest(item)">
            测试
          </wd-button>
          <wd-button v-if="hasAccessByCodes(['ai1:model-provider:delete'])" size="small" type="danger" variant="plain" @click="handleDelete(item)">
            删除
          </wd-button>
        </view>
      </view>
      <view v-if="list.length > 0" class="text-center text-22rpx text-[#999]">
        共 {{ list.length }} 条
      </view>
    </view>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['ai1:model-provider:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleAdd"
    />

    <!-- 连通测试结果 -->
    <ProviderTestPopup v-model="testVisible" :provider="testProvider" />
  </view>
</template>

<script lang="ts" setup>
import type { AiModelProviderRespVO } from '@/api/ai1/model/provider'
import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'
import { deleteModelProvider, getSimpleModelProviderList } from '@/api/ai1/model/provider'
import { useAccess } from '@/hooks/useAccess'
import { getDictLabel } from '@/hooks/useDict'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import ProviderTestPopup from './modules/provider-test-popup.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const loading = ref(false) // 列表加载状态
const list = ref<AiModelProviderRespVO[]>([]) // 列表数据，包含禁用的供应商
const keyword = ref('') // 搜索关键词
const testVisible = ref(false) // 连通测试弹窗显示状态
const testProvider = ref<AiModelProviderRespVO>() // 连通测试的供应商
const filteredList = computed(() => { // 按名称、平台过滤后的列表
  const value = keyword.value.trim().toLowerCase()
  if (!value) {
    return list.value
  }
  return list.value.filter(item =>
    [item.name, item.platform, getDictLabel(DICT_TYPE.AI_PLATFORM, item.platform)].some(text =>
      text?.toLowerCase().includes(value),
    ),
  )
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/model/model/index')
}

/** 查询供应商列表 */
async function getList() {
  loading.value = true
  try {
    list.value = await getSimpleModelProviderList()
  } finally {
    loading.value = false
  }
}

/** 列表与模型页同步刷新 */
function reload() {
  getList()
}

/** 新增供应商 */
function handleAdd() {
  uni.navigateTo({ url: '/pages-ai1/model/provider/form/index' })
}

/** 编辑供应商 */
function handleEdit(item: AiModelProviderRespVO) {
  uni.navigateTo({ url: `/pages-ai1/model/provider/form/index?id=${item.id}` })
}

/** 连通测试 */
function handleTest(item: AiModelProviderRespVO) {
  testProvider.value = item
  testVisible.value = true
}

/** 删除供应商：其下有模型时由后端拒绝删除 */
async function handleDelete(item: AiModelProviderRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: `确定要删除模型供应商【${item.name}】吗？` })
  } catch {
    return
  }
  await deleteModelProvider(item.id!)
  toast.success('删除成功')
  uni.$emit('ai1:model-provider:reload')
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:model-provider:reload', reload)
  getList()
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:model-provider:reload', reload)
})
</script>
