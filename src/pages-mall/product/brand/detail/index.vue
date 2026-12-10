<!-- 商品品牌详情页 -->
<script lang="ts" setup>
import type { ProductBrandRespVO } from '@/api/mall/product/brand'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteBrand, getBrand } from '@/api/mall/product/brand'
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
const detailData = ref<ProductBrandRespVO>({} as ProductBrandRespVO)
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/product/brand/index')
}

/** 加载详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getBrand(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑 */
function handleEdit() {
  uni.navigateTo({ url: `/pages-mall/product/brand/form/index?id=${props.id}` })
}

/** 删除 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该品牌吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteBrand(props.id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mall:product-brand:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('mall:product-brand:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:product-brand:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="品牌详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="品牌名称" :value="detailData.name || '-'" />
      <wd-cell title="品牌图片">
        <wd-img v-if="detailData.picUrl" :src="detailData.picUrl" width="112rpx" height="112rpx" radius="8rpx" mode="aspectFill" enable-preview />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="品牌排序" :value="detailData.sort != null ? String(detailData.sort) : '-'" />
      <wd-cell title="品牌状态">
        <dict-tag v-if="detailData.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="品牌描述" :value="detailData.description || '-'" />
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime) || '-'" />
    </wd-cell-group>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['product:brand:update', 'product:brand:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['product:brand:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['product:brand:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
