<!-- 商品分类详情页 -->
<script lang="ts" setup>
import type { ProductCategoryRespVO } from '@/api/mall/product/category'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { deleteCategory, getCategory, getCategoryList } from '@/api/mall/product/category'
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
const detailData = ref<ProductCategoryRespVO>({} as ProductCategoryRespVO)
const deleting = ref(false)
const categoryNameMap = ref<Record<number, string>>({}) // 分类编号到名称映射，用于回显上级分类名

const parentName = computed(() => {
  const parentId = detailData.value.parentId
  if (parentId == null || parentId === 0) {
    return '顶级分类'
  }
  return categoryNameMap.value[parentId] || `分类 #${parentId}`
}) // 上级分类名称：0 或空为顶级分类，否则从映射取名

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/product/category/index')
}

/** 加载详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    // 同时加载分类列表以解析上级分类名
    const [detail, all] = await Promise.all([
      getCategory(props.id),
      getCategoryList({}),
    ])
    const map: Record<number, string> = {}
    all.forEach((item) => {
      if (item.id != null) {
        map[item.id] = item.name
      }
    })
    categoryNameMap.value = map
    detailData.value = detail
  } finally {
    toast.close()
  }
}

/** 编辑 */
function handleEdit() {
  uni.navigateTo({ url: `/pages-mall/product/category/form/index?id=${props.id}` })
}

/** 删除 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该分类吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteCategory(props.id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mall:product-category:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('mall:product-category:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:product-category:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="分类详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="分类名称" :value="detailData.name || '-'" />
      <wd-cell title="上级分类" :value="parentName" />
      <wd-cell title="分类图片">
        <wd-img v-if="detailData.picUrl" :src="detailData.picUrl" width="112rpx" height="112rpx" radius="8rpx" mode="aspectFill" enable-preview />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="分类排序" :value="detailData.sort != null ? String(detailData.sort) : '-'" />
      <wd-cell title="开启状态">
        <dict-tag v-if="detailData.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime) || '-'" />
    </wd-cell-group>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['product:category:update', 'product:category:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['product:category:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['product:category:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
