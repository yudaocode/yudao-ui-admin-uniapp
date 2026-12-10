<!-- Banner 详情页 -->
<script lang="ts" setup>
import type { BannerRespVO } from '@/api/mall/promotion/banner'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteBanner, getBanner } from '@/api/mall/promotion/banner'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<BannerRespVO>({} as BannerRespVO)
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/banner/index')
}

/** 加载 Banner 详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getBanner(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑 Banner */
function handleEdit() {
  uni.navigateTo({ url: `/pages-mall/promotion/banner/form/index?id=${props.id}` })
}

/** 删除 Banner */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该 Banner 吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteBanner(props.id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-banner:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('mall:promotion-banner:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-banner:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="Banner 详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="编号" :value="detailData.id != null ? String(detailData.id) : '-'" />
      <wd-cell title="标题" :value="detailData.title || '-'" />
      <wd-cell title="图片">
        <wd-img v-if="detailData.picUrl" :src="detailData.picUrl" width="112rpx" height="112rpx" radius="8rpx" mode="aspectFill" enable-preview />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="跳转地址" :value="detailData.url || '-'" />
      <wd-cell title="位置">
        <dict-tag v-if="detailData.position != null" :type="DICT_TYPE.PROMOTION_BANNER_POSITION" :value="detailData.position" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="排序" :value="detailData.sort != null ? String(detailData.sort) : '-'" />
      <wd-cell title="状态">
        <dict-tag v-if="detailData.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="描述" :value="detailData.memo || '-'" />
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime) || '-'" />
    </wd-cell-group>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['promotion:banner:update', 'promotion:banner:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['promotion:banner:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:banner:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
