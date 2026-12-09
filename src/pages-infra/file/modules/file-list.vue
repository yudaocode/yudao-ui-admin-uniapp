<script lang="ts" setup>
import type { FilePageReqVO, FileRespVO } from '@/api/infra/file'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, onUnmounted, ref } from 'vue'

import { deleteFile, getFilePage, uploadFile } from '@/api/infra/file'
import { useAccess } from '@/hooks/useAccess'
import { formatDateTime } from '@/utils/date'
import { formatFileSize, openFile } from '@/utils/download'

import SearchForm from './file-search-form.vue'

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const list = ref<FileRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<FileRespVO>>() // 分页组件引用
const queryParams = ref<FilePageReqVO>({}) // 查询参数

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getFilePage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: FilePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 上传文件 */
function handleUpload() {
  uni.chooseImage({
    count: 1,
    success: async (res) => {
      const filePath = res.tempFilePaths[0]
      try {
        toast.loading('上传中...')
        await uploadFile(filePath)
        toast.success('上传成功')
        // 刷新列表
        handleRefresh()
      } catch {
        toast.show('上传失败')
      }
    },
  })
}

/** 复制链接 */
function handleCopyUrl(item: FileRespVO) {
  if (!item.url) {
    toast.show('文件 URL 为空')
    return
  }
  uni.setClipboardData({
    data: item.url,
    success: () => {
      toast.success('复制成功')
    },
  })
}

/** 查看文件详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-infra/file/detail/index?id=${id}`,
  })
}

/** 删除文件 */
async function handleDelete(item: FileRespVO) {
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除文件"${item.name || item.path}"吗？`,
    })
  } catch {
    return
  }
  // 执行删除
  try {
    toast.loading('删除中...')
    await deleteFile(item.id!)
    toast.success('删除成功')
    // 刷新列表
    handleRefresh()
  } catch {
    toast.show('删除失败')
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('infra:file:reload', handleRefresh)
})

/** 卸载 */
onUnmounted(() => {
  uni.$off('infra:file:reload', handleRefresh)
})
</script>

<template>
  <view class="h-full min-h-0 flex flex-col">
    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无文件数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-center justify-between">
              <view class="line-clamp-1 text-32rpx text-[#333] font-semibold">
                {{ item.name || item.path }}
              </view>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">文件路径：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.path }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">文件类型：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.type }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">文件大小：</text>
              <text>{{ formatFileSize(item.size) }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">上传时间：</text>
              <text>{{ formatDateTime(item.createTime) }}</text>
            </view>
            <view v-if="item.type && item.type.includes('image')" class="mb-12rpx">
              <wd-img
                :src="item.url"
                mode="aspectFit"
                width="100%"
                height="200rpx"
                enable-preview
                @click.stop
              />
            </view>
            <!-- 操作按钮 -->
            <view class="mt-16rpx flex justify-end gap-16rpx">
              <wd-button size="small" type="primary" variant="plain" @click.stop="openFile(item.url)">
                打开
              </wd-button>
              <wd-button size="small" type="info" @click.stop="handleCopyUrl(item)">
                复制链接
              </wd-button>
              <wd-button
                v-if="hasAccessByCodes(['infra:file:delete'])"
                size="small" type="danger" @click.stop="handleDelete(item)"
              >
                删除
              </wd-button>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 上传按钮 -->
    <wd-fab
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleUpload"
    />
  </view>
</template>
