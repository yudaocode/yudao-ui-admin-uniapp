<!-- 模型列表页 -->
<script lang="ts" setup>
import type { AiModelPageReqVO, AiModelRespVO } from '@/api/ai1/model/model'
import type { AiModelProviderRespVO } from '@/api/ai1/model/provider'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { deleteModel, getModelPage, testModel } from '@/api/ai1/model/model'
import { getSimpleModelProviderList } from '@/api/ai1/model/provider'
import { useAccess } from '@/hooks/useAccess'
import { getDictLabel } from '@/hooks/useDict'
import { navigateBackPlus } from '@/utils'
import { AiModelTypeEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatMsDuration } from '@/utils/date'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const providerLoading = ref(true)
const providerList = ref<AiModelProviderRespVO[]>([]) // 模型供应商列表，包含禁用的供应商
const selectedProvider = ref<AiModelProviderRespVO>()
const isSelectedProviderEnabled = computed(() => selectedProvider.value?.status === CommonStatusEnum.ENABLE) // 选中的供应商是否启用
const list = ref<AiModelRespVO[]>([])
const queryParams = ref<AiModelPageReqVO>({})
const pagingRef = ref<ZPagingRef<AiModelRespVO>>()
const testingId = ref<number>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载模型供应商：保留当前选中；选中的供应商不存在时，选中第一个 */
async function loadProviders() {
  providerLoading.value = true
  try {
    providerList.value = await getSimpleModelProviderList()
  } finally {
    providerLoading.value = false
  }
  selectedProvider.value = providerList.value.find(item => item.id === selectedProvider.value?.id) ?? providerList.value[0]
  handleRefresh()
}

/** 切换供应商 */
function handleProviderSelect(item: AiModelProviderRespVO) {
  if (item.id === selectedProvider.value?.id) {
    return
  }
  selectedProvider.value = item
  handleRefresh()
}

/** 管理供应商 */
function handleProviderManage() {
  uni.navigateTo({ url: '/pages-ai1/model/provider/index' })
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  const providerId = selectedProvider.value?.id
  if (!providerId) {
    pagingRef.value?.completeByTotal([], 0)
    return
  }
  try {
    const params = {
      ...queryParams.value,
      providerId,
      pageNo,
      pageSize,
    }
    const data = await getModelPage(params)
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索列表 */
function handleQuery(data?: AiModelPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 新增模型：带上选中的供应商 */
function handleAdd() {
  if (!selectedProvider.value) {
    toast.warning('请先新增或选择模型供应商')
    return
  }
  if (!isSelectedProviderEnabled.value) {
    toast.warning('选中的模型供应商已禁用')
    return
  }
  uni.navigateTo({
    url: `/pages-ai1/model/model/form/index?providerId=${selectedProvider.value.id}&platform=${selectedProvider.value.platform}`,
  })
}

/** 从选中的供应商导入远程模型 */
function handleImport() {
  uni.navigateTo({ url: `/pages-ai1/model/model/import/index?providerId=${selectedProvider.value?.id}` })
}

/** 编辑模型 */
function handleEdit(item: AiModelRespVO) {
  uni.navigateTo({ url: `/pages-ai1/model/model/form/index?id=${item.id}` })
}

/** 验证模型：按类型实际调用一次，展示根因 */
async function handleTest(item: AiModelRespVO) {
  testingId.value = item.id
  try {
    const result = await testModel(item.id!)
    const detail = `${result.message}${result.elapsedMs != null ? `（${formatMsDuration(result.elapsedMs)}）` : ''}`
    if (result.success) {
      toast.success(detail)
    } else {
      dialog.alert({ title: '验证失败', msg: detail })
    }
  } finally {
    testingId.value = undefined
  }
}

/** 删除模型 */
async function handleDelete(item: AiModelRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: `确定要删除模型【${item.name}】吗？` })
  } catch {
    return
  }
  await deleteModel(item.id!)
  toast.success('删除成功')
  handleRefresh()
}

/** 查看模型详情 */
function handleDetail(item: AiModelRespVO) {
  uni.navigateTo({
    url: `/pages-ai1/model/model/detail/index?id=${item.id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:model:reload', handleRefresh)
  uni.$on('ai1:model-provider:reload', loadProviders)
  loadProviders()
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:model:reload', handleRefresh)
  uni.$off('ai1:model-provider:reload', loadProviders)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="模型管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 模型供应商 -->
    <view class="bg-white px-24rpx pb-16rpx pt-20rpx">
      <view class="mb-16rpx flex items-center justify-between">
        <text class="text-28rpx text-[#333] font-semibold">模型供应商</text>
        <view class="flex items-center text-26rpx text-[#1677ff]" @click="handleProviderManage">
          <text>管理供应商</text>
          <wd-icon name="arrow-right" size="26rpx" />
        </view>
      </view>
      <scroll-view v-if="providerList.length > 0" scroll-x class="whitespace-nowrap">
        <view
          v-for="item in providerList"
          :key="item.id"
          class="mr-16rpx inline-flex items-center gap-12rpx border rounded-12rpx border-solid px-20rpx py-14rpx"
          :class="item.id === selectedProvider?.id ? 'border-[#1677ff] bg-[#e8f3ff]' : 'border-[#eee] bg-white'"
          @click="handleProviderSelect(item)"
        >
          <wd-img v-if="item.avatar" :src="item.avatar" width="40rpx" height="40rpx" radius="8rpx" mode="aspectFit" />
          <view v-else class="h-40rpx w-40rpx flex items-center justify-center rounded-8rpx bg-[#f0f5ff] text-22rpx text-[#1677ff]">
            {{ item.name?.charAt(0) }}
          </view>
          <view>
            <view class="text-26rpx text-[#333]">
              {{ item.name }}
            </view>
            <view class="text-20rpx text-[#999]">
              {{ getDictLabel(DICT_TYPE.AI_PLATFORM, item.platform) || item.platform }}
              <text v-if="item.status !== CommonStatusEnum.ENABLE" class="text-[#f5222d]"> · 已禁用</text>
            </view>
          </view>
        </view>
      </scroll-view>
      <view v-else class="py-16rpx text-24rpx text-[#999]">
        {{ providerLoading ? '模型供应商加载中' : '暂无模型供应商，请先新增模型供应商' }}
      </view>
      <!-- 从供应商导入 -->
      <view
        v-if="selectedProvider && hasAccessByCodes(['ai1:model:create']) && hasAccessByCodes(['ai1:model-provider:update'])"
        class="mt-16rpx"
      >
        <wd-button size="small" variant="plain" @click="handleImport">
          从供应商导入
        </wd-button>
      </view>
    </view>

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 模型列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      :auto="false"
      :empty-view-text="selectedProvider ? '暂无模型' : '请先选择模型供应商'"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item)"
        >
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="shrink-0">
              <wd-img v-if="item.iconUrl" :src="item.iconUrl" width="72rpx" height="72rpx" radius="12rpx" mode="aspectFit" />
              <view v-else class="h-72rpx w-72rpx flex items-center justify-center rounded-12rpx bg-[#f5f5f5]">
                <wd-icon name="robot" size="40rpx" color="#bbb" />
              </view>
            </view>
            <view class="min-w-0 flex-1">
              <view class="truncate text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
              <view class="mt-8rpx break-all text-24rpx text-[#999]">
                {{ item.model }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.AI_MODEL_TYPE" :value="item.type" />
          </view>
          <view v-if="item.description" class="line-clamp-2 mb-12rpx text-24rpx text-[#666]">
            {{ item.description }}
          </view>
          <view class="flex flex-wrap items-center gap-x-24rpx gap-y-8rpx text-24rpx text-[#666]">
            <view>
              状态：<dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </view>
            <text>排序：{{ item.sort }}</text>
            <text v-if="item.type === AiModelTypeEnum.CHAT">温度：{{ item.temperature }}</text>
            <text v-if="item.type === AiModelTypeEnum.CHAT">上下文窗口：{{ item.contextTokens }}</text>
            <text v-if="item.type === AiModelTypeEnum.CHAT">输出 Token 上限：{{ item.maxOutputTokens }}</text>
          </view>
          <!-- 操作 -->
          <view class="mt-16rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx" @click.stop>
            <wd-button
              v-if="hasAccessByCodes(['ai1:model:update'])"
              size="small"
              variant="plain"
              @click="handleEdit(item)"
            >
              编辑
            </wd-button>
            <wd-button
              v-if="hasAccessByCodes(['ai1:model:update'])"
              size="small"
              variant="plain"
              :loading="testingId === item.id"
              :disabled="!isSelectedProviderEnabled"
              @click="handleTest(item)"
            >
              验证
            </wd-button>
            <wd-button
              v-if="hasAccessByCodes(['ai1:model:delete'])"
              size="small"
              type="danger"
              variant="plain"
              @click="handleDelete(item)"
            >
              删除
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['ai1:model:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleAdd"
    />
  </view>
</template>
