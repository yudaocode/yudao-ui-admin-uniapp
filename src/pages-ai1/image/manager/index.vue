<!-- 绘图列表页 -->
<script lang="ts" setup>
import type { AiImageRespVO } from '@/api/ai1/image'
import type { UserSimpleRespVO } from '@/api/system/user'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getImagePage, updateImage } from '@/api/ai1/image'
import { getSimpleUserList } from '@/api/system/user'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { AiImageStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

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
const list = ref<AiImageRespVO[]>([])
const pagingRef = ref<any>()
const queryParams = ref<Record<string, any>>({})
const userList = ref<UserSimpleRespVO[]>([])

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询绘图列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const params = {
      ...queryParams.value,
      pageNo,
      pageSize,
    }
    const data = await getImagePage(params)
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data?: Record<string, any>) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看绘图详情 */
function handleDetail(item: AiImageRespVO) {
  uni.navigateTo({
    url: `/pages-ai1/image/manager/detail/index?id=${item.id}`,
  })
}

/** 公开 / 不公开 */
async function handlePublicStatus(item: AiImageRespVO) {
  const publicStatus = !item.publicStatus
  try {
    await dialog.confirm({ title: '提示', msg: `确认要将该图片设为【${publicStatus ? '公开' : '不公开'}】吗？` })
  } catch {
    return
  }
  await updateImage({ id: item.id, publicStatus })
  toast.success('操作成功')
  handleRefresh()
}

/** 获取用户昵称 */
function getUserName(userId?: number) {
  return userList.value.find(user => user.id === userId)?.nickname || String(userId || '-')
}

/** 初始化 */
onMounted(async () => {
  uni.$on('ai1:image:reload', handleRefresh)
  userList.value = await getSimpleUserList().catch(() => [])
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:image:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="图片生成管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 绘图列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无绘图记录"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item)"
        >
          <wd-img
            v-if="item.picUrl"
            :src="item.picUrl"
            width="100%"
            height="420rpx"
            mode="aspectFill"
          />
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1">
                <view class="line-clamp-2 text-30rpx text-[#333] font-semibold">
                  {{ item.prompt || `#${item.id}` }}
                </view>
                <view class="mt-8rpx text-22rpx text-[#999]">
                  #{{ item.id }} · {{ formatDateTime(item.createTime) }}
                </view>
              </view>
              <dict-tag :type="DICT_TYPE.AI_IMAGE_STATUS" :value="item.status" />
            </view>
            <view class="flex flex-wrap items-center gap-8rpx text-24rpx text-[#999]">
              <dict-tag :type="DICT_TYPE.AI_IMAGE_MODE" :value="item.mode" />
              <dict-tag :type="DICT_TYPE.AI_PLATFORM" :value="item.platform" />
              <text>{{ item.model || '-' }}</text>
            </view>
            <view class="mt-8rpx text-24rpx text-[#999]">
              用户：{{ getUserName(item.userId) }} · {{ item.publicStatus ? '已公开' : '未公开' }}<text v-if="item.parentId"> · 来源 #{{ item.parentId }}</text>
            </view>
            <view v-if="item.status === AiImageStatusEnum.IN_PROGRESS" class="mt-16rpx">
              <wd-progress :percentage="item.progress || 0" />
            </view>
            <view v-if="item.errorMessage" class="line-clamp-3 mt-12rpx text-24rpx text-[#f56c6c]">
              {{ item.errorMessage }}
            </view>
            <!-- 操作：公开 / 不公开 -->
            <view v-if="hasAccessByCodes(['ai1:image:update'])" class="mt-16rpx flex justify-end" @click.stop>
              <wd-button
                size="small"
                variant="plain"
                :type="item.publicStatus ? 'warning' : 'success'"
                :disabled="!item.publicStatus && item.status !== AiImageStatusEnum.SUCCESS"
                @click="handlePublicStatus(item)"
              >
                {{ item.publicStatus ? '不公开' : '公开' }}
              </wd-button>
            </view>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
