<!-- 绘图详情页 -->
<script lang="ts" setup>
import type { AiImageRespVO } from '@/api/ai/image'
import type { UserSimpleRespVO } from '@/api/system/user'

import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getImage, updateImage } from '@/api/ai/image'
import { getSimpleUserList } from '@/api/system/user'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { AiImageStatusEnum } from '@/utils/constants'
import { parseId } from '@/utils/id'

import ImageDetail from '../../components/image-detail.vue'

const props = defineProps<{
  id?: number | any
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
const detailData = ref<AiImageRespVO>()
const updating = ref(false) // 公开状态修改中
const userList = ref<UserSimpleRespVO[]>([])

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/image/manager/index')
}

/** 加载绘图详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getImage(id)
  } finally {
    toast.close()
  }
}

/** 打开来源、派生作品 */
function handleOpen(id: number) {
  uni.navigateTo({ url: `/pages-ai/image/manager/detail/index?id=${id}` })
}

/** 公开 / 不公开 */
async function handlePublicStatus() {
  if (!detailData.value) {
    return
  }
  const publicStatus = !detailData.value.publicStatus
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认要将该图片设为【${publicStatus ? '公开' : '不公开'}】吗？`,
    })
  } catch {
    return
  }
  updating.value = true
  try {
    await updateImage({ id: detailData.value.id, publicStatus })
    detailData.value.publicStatus = publicStatus
    toast.success('操作成功')
    uni.$emit('ai1:image:reload')
  } finally {
    updating.value = false
  }
}

/** 获取用户昵称 */
function getUserName(userId?: number) {
  return userList.value.find(user => user.id === userId)?.nickname ?? userId
}

/** 初始化 */
onMounted(async () => {
  await Promise.all([
    getDetail(),
    getSimpleUserList().then(data => userList.value = data),
  ])
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="绘图详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容：管理员视角 -->
    <view v-if="detailData" class="pb-160rpx">
      <wd-cell-group border>
        <wd-cell title="用户" :value="getUserName(detailData.userId)" />
      </wd-cell-group>
      <ImageDetail :image="detailData" scope="admin" @open="handleOpen" />
    </view>

    <!-- 底部操作按钮 -->
    <view v-if="detailData && hasAccessByCodes(['ai1:image:update'])" class="yd-detail-footer">
      <wd-button
        :type="detailData.publicStatus ? 'warning' : 'success'"
        block
        :disabled="!detailData.publicStatus && detailData.status !== AiImageStatusEnum.SUCCESS"
        :loading="updating"
        @click="handlePublicStatus"
      >
        {{ detailData.publicStatus ? '不公开' : '公开' }}
      </wd-button>
    </view>
  </view>
</template>
