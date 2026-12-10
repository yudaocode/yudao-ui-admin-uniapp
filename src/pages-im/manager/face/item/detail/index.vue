<!-- 表情详情页 -->
<script lang="ts" setup>
import type { ImFacePackItemRespVO } from '@/api/im/manager/face/item'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteManagerFacePackItem, getManagerFacePackItem } from '@/api/im/manager/face/item'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<ImFacePackItemRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-im/manager/face/item/index')
}

/** 加载表情详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getManagerFacePackItem(parseId(props.id) as number)
  } finally {
    toast.close()
  }
}

/** 编辑表情 */
function handleEdit() {
  uni.navigateTo({
    url: `/pages-im/manager/face/item/form/index?id=${props.id}`,
  })
}

/** 删除表情 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该表情吗？',
    })
  } catch {
    return
  }
  // 发起删除
  deleting.value = true
  try {
    await deleteManagerFacePackItem(parseId(props.id) as number)
    toast.success('删除成功')
    uni.$emit('im:manager:face-pack-item:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('im:manager:face-pack-item:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('im:manager:face-pack-item:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="表情详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="表情图" center>
          <wd-img
            v-if="detailData?.url"
            :src="detailData.url"
            width="120rpx"
            height="120rpx"
            radius="12rpx"
            mode="aspectFit"
            enable-preview
          />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="表情名" :value="detailData?.name || '-'" />
        <wd-cell title="尺寸" :value="detailData ? `${detailData.width} × ${detailData.height}` : '-'" />
        <wd-cell title="排序" :value="detailData?.sort ?? '-'" />
        <wd-cell title="状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['im:manager:face-pack-item:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['im:manager:face-pack-item:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
