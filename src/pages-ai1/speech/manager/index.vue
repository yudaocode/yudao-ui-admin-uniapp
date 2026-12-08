<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="语音生成管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 语音列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无语音"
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
          <view class="flex items-start justify-between gap-16rpx">
            <view class="line-clamp-2 min-w-0 flex-1 break-all text-28rpx text-[#333] font-semibold">
              {{ item.inputText || '-' }}
            </view>
            <wd-tag :type="getSpeechStatusTagType(item.status)" class="shrink-0">
              {{ AiSpeechStatusLabels[item.status] || '-' }}
            </wd-tag>
          </view>
          <view class="mt-12rpx flex items-center gap-12rpx text-24rpx text-[#999]">
            <text>用户：{{ item.userNickname || '-' }}</text>
            <dict-tag :type="DICT_TYPE.AI_PLATFORM" :value="item.platform" />
          </view>
          <view class="mt-8rpx truncate text-24rpx text-[#999]">
            {{ item.model }} · {{ getSpeechVoiceLabel(item) }} · {{ getSpeechFormatLabel(item.format) }} · {{ formatSpeechSpeed(item.speed) }} · {{ formatSpeechSize(item.audioSize) }}
          </view>
          <view v-if="item.status === AiSpeechStatusEnum.FAIL" class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#f5222d]">
            {{ item.errorMessage || '-' }}
          </view>
          <view class="mt-12rpx flex items-center justify-between">
            <text class="text-22rpx text-[#999]">{{ formatDateTime(item.createTime) }}</text>
            <wd-button
              v-if="hasAccessByCodes(['ai1:speech:delete'])"
              size="small" type="danger" variant="plain"
              @click.stop="handleDelete(item)"
            >
              删除
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>

<script lang="ts" setup>
import type { AiSpeechRespVO } from '@/api/ai1/speech'
import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'
import { deleteSpeech, getSpeechPage } from '@/api/ai1/speech'
import { useAccess } from '@/hooks/useAccess'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'
import {
  formatSpeechSize,
  formatSpeechSpeed,
  getSpeechFormatLabel,
  getSpeechVoiceLabel,
} from '@/pages-ai1/utils/format'
import {
  AiSpeechStatusEnum,
  AiSpeechStatusLabels,
  getSpeechStatusTagType,
} from '@/pages-ai1/utils/speech'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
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
const list = ref<AiSpeechRespVO[]>([]) // 列表数据
const pagingRef = ref<any>() // 分页组件引用
const queryParams = ref<Record<string, any>>({}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询语音列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const params = {
      ...queryParams.value,
      pageNo,
      pageSize,
    }
    const data = await getSpeechPage(params)
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索按钮操作 */
function handleQuery(data?: Record<string, any>) {
  queryParams.value = { ...data }
  reload()
}

/** 重置按钮操作 */
function handleReset() {
  handleQuery()
}

/** 重新加载 */
function reload() {
  pagingRef.value?.reload()
}

/** 查看详情 */
function handleDetail(item: AiSpeechRespVO) {
  if (!hasAccessByCodes(['ai1:speech:query'])) {
    return
  }
  uni.navigateTo({ url: `/pages-ai1/speech/manager/detail/index?id=${item.id}` })
}

/** 删除语音 */
async function handleDelete(item: AiSpeechRespVO) {
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定删除该语音吗？',
    })
  } catch {
    return
  }
  await deleteSpeech(item.id)
  toast.success('删除成功')
  reload()
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:speech-manager:reload', reload)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:speech-manager:reload', reload)
})
</script>
