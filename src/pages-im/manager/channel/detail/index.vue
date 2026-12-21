<!-- 频道详情页 -->
<script lang="ts" setup>
import type { ImChannelRespVO } from '@/api/im/manager/channel'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteManagerChannel, getManagerChannel } from '@/api/im/manager/channel'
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
const detailData = ref<ImChannelRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-im/manager/channel/index')
}

/** 加载频道详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getManagerChannel(parseId(props.id) as number)
  } finally {
    toast.close()
  }
}

/** 编辑频道 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-im/manager/channel/form/index?id=${id}`,
  })
}

/** 删除频道 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该频道吗？',
    })
  } catch {
    return
  }
  // 发起删除
  deleting.value = true
  try {
    await deleteManagerChannel(id)
    toast.success('删除成功')
    uni.$emit('im:manager:channel:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('im:manager:channel:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('im:manager:channel:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="频道详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="频道头像" center>
          <wd-img
            v-if="detailData?.avatar"
            :src="detailData.avatar"
            width="96rpx"
            height="96rpx"
            radius="12rpx"
            mode="aspectFill"
            enable-preview
          />
        </wd-cell>
        <wd-cell title="频道编码" :value="detailData?.code" />
        <wd-cell title="频道名称" :value="detailData?.name" />
        <wd-cell title="排序" :value="detailData?.sort" />
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['im:manager:channel:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['im:manager:channel:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
