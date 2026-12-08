<template>
  <!-- 搜索组件 -->
  <ProjectSearchForm @search="handleQuery" @reset="handleReset" />

  <!-- 项目列表 -->
  <z-paging
    ref="pagingRef"
    v-model="list"
    :fixed="false"
    class="min-h-0 flex-1"
    :default-page-size="10"
    :refresher-enabled="true"
    :inside-more="true"
    :loading-more-default-as-loading="true"
    empty-view-text="暂无短剧项目"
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
          <view class="min-w-0 flex-1 break-all text-30rpx text-[#333] font-semibold">
            {{ item.name }}
          </view>
          <dict-tag :type="DICT_TYPE.AI_DRAMA_PROJECT_STATUS" :value="item.status" />
        </view>
        <view class="mt-12rpx flex flex-wrap items-center gap-8rpx text-24rpx text-[#999]">
          <dict-tag v-if="item.style" :type="DICT_TYPE.AI_DRAMA_STYLE" :value="item.style" />
          <text v-if="item.composeAspectRatio">{{ item.composeAspectRatio }}</text>
          <text>镜头 {{ item.storyboardSuccessCount || 0 }} / {{ item.storyboardCount || 0 }}</text>
        </view>
        <view class="mt-12rpx flex flex-wrap items-center gap-8rpx text-24rpx text-[#999]">
          <text>用户：{{ item.userNickname || '-' }}</text>
          <text>· 成片：</text>
          <dict-tag v-if="item.composeStatus" :type="DICT_TYPE.AI_DRAMA_STATUS" :value="item.composeStatus" />
          <text v-else>未合成</text>
          <text v-if="item.composeStatus === AiDramaStatusEnum.SUCCESS">· {{ formatDramaDuration(item.composeDuration) }}</text>
        </view>
        <view class="mt-12rpx text-22rpx text-[#999]">
          #{{ item.id }} · 更新于 {{ formatDateTime(item.updateTime) || '-' }}
        </view>
        <view class="mt-16rpx flex items-center justify-between gap-16rpx" @click.stop>
          <text class="text-26rpx text-[#666]">{{ item.publicStatus ? '已公开' : '未公开' }}</text>
          <wd-button
            v-if="hasAccessByCodes(['ai1:drama:update'])"
            size="small"
            variant="plain"
            :type="item.publicStatus ? 'warning' : 'success'"
            :disabled="!item.publicStatus && item.composeStatus !== AiDramaStatusEnum.SUCCESS"
            @click="handlePublicStatus(item)"
          >
            {{ item.publicStatus ? '不公开' : '公开' }}
          </wd-button>
        </view>
      </view>
    </view>
  </z-paging>
</template>

<script lang="ts" setup>
import type { AiDramaProjectRespVO } from '@/api/ai1/drama/project'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, onUnmounted, ref } from 'vue'
import { getDramaProjectPage, updateDramaProjectPublicStatus } from '@/api/ai1/drama/project'
import { useAccess } from '@/hooks/useAccess'
import { formatDramaDuration } from '@/pages-ai1/utils/format'
import { AiDramaStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import ProjectSearchForm from './project-search-form.vue'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const list = ref<AiDramaProjectRespVO[]>([]) // 项目列表
const pagingRef = ref<any>() // 分页组件引用
const queryParams = ref<Record<string, any>>({}) // 查询参数

/** 查询项目列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getDramaProjectPage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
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

/** 查看项目详情 */
function handleDetail(item: AiDramaProjectRespVO) {
  uni.navigateTo({ url: `/pages-ai1/drama/manager/detail/index?id=${item.id}` })
}

/** 公开 / 不公开：已公开的项目不论当前状态都可撤回，未公开的项目需成片完成才能公开 */
async function handlePublicStatus(item: AiDramaProjectRespVO) {
  const publicStatus = !item.publicStatus
  try {
    await dialog.confirm({ title: '提示', msg: `确认要将该项目设为【${publicStatus ? '公开' : '不公开'}】吗？` })
  } catch {
    return
  }
  await updateDramaProjectPublicStatus({ id: item.id, publicStatus })
  toast.success('更新成功')
  reload()
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:drama:reload', reload)
})

/** 卸载 */
onUnmounted(() => {
  uni.$off('ai1:drama:reload', reload)
})
</script>
