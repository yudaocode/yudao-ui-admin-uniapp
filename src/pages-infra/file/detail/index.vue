<!-- 文件详情页 -->
<script lang="ts" setup>
import type { FileRespVO } from '@/api/infra/file'

import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteFile, getFile } from '@/api/infra/file'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { formatFileSize, openFile } from '@/utils/download'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<FileRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/file/index')
}

/** 加载文件详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getFile(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 复制链接 */
function handleCopyUrl() {
  if (!detailData.value?.url) {
    toast.show('文件 URL 为空')
    return
  }
  uni.setClipboardData({
    data: detailData.value.url,
    success: () => {
      uni.hideToast()
      toast.success('复制成功')
    },
  })
}

/** 删除文件 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该文件吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteFile(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('infra:file:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="文件详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="文件编号" :value="detailData?.id" />
        <wd-cell title="文件名" :value="detailData?.name" />
        <wd-cell title="文件路径" :value="detailData?.path" />
        <wd-cell title="文件 URL" :value="detailData?.url" />
        <wd-cell title="文件大小" :value="formatFileSize(detailData?.size)" />
        <wd-cell title="文件类型" :value="detailData?.type" />
        <wd-cell title="上传时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
      <!-- 文件预览 -->
      <view v-if="detailData?.type && detailData.type.includes('image')" class="m-24rpx">
        <view class="mb-16rpx text-28rpx text-[#999]">
          文件预览
        </view>
        <wd-img
          :src="detailData.url"
          mode="aspectFit"
          width="100%"
          height="400rpx"
          enable-preview
        />
      </view>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="primary" variant="plain" @click="openFile(detailData?.url)">
          打开
        </wd-button>
        <wd-button class="flex-1" type="info" @click="handleCopyUrl">
          复制链接
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['infra:file:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
