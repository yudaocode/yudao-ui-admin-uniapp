<!-- 文章详情页 -->
<script lang="ts" setup>
import type { ArticleRespVO } from '@/api/mall/promotion/article'
import type { ArticleCategorySimpleRespVO } from '@/api/mall/promotion/article-category'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { deleteArticle, getArticle } from '@/api/mall/promotion/article'
import { getSimpleArticleCategoryList } from '@/api/mall/promotion/article-category'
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
const detailData = ref<ArticleRespVO>({} as ArticleRespVO)
const deleting = ref(false)
const categories = ref<ArticleCategorySimpleRespVO[]>([]) // 文章分类（按 id 解析名称）
const categoryName = computed(() => categories.value.find(c => c.id === detailData.value.categoryId)?.name || '-')

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/article/index')
}

/** 加载文章详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getArticle(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑文章 */
function handleEdit() {
  uni.navigateTo({ url: `/pages-mall/promotion/article/form/index?id=${props.id}` })
}

/** 删除文章 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该文章吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteArticle(props.id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-article:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  categories.value = await getSimpleArticleCategoryList()
  getDetail()
  uni.$on('mall:promotion-article:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-article:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="文章详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="编号" :value="detailData.id != null ? String(detailData.id) : '-'" />
      <wd-cell title="文章标题" :value="detailData.title || '-'" />
      <wd-cell title="文章分类" :value="categoryName" />
      <wd-cell title="文章作者" :value="detailData.author || '-'" />
      <wd-cell title="文章封面">
        <wd-img v-if="detailData.picUrl" :src="detailData.picUrl" width="112rpx" height="112rpx" radius="8rpx" mode="aspectFill" enable-preview />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="文章简介" :value="detailData.introduction || '-'" />
      <wd-cell title="浏览量" :value="detailData.browseCount != null ? String(detailData.browseCount) : '-'" />
      <wd-cell title="排序" :value="detailData.sort != null ? String(detailData.sort) : '-'" />
      <wd-cell title="状态">
        <dict-tag v-if="detailData.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="是否热门" :value="detailData.recommendHot != null ? (detailData.recommendHot ? '是' : '否') : '-'" />
      <wd-cell title="是否轮播" :value="detailData.recommendBanner != null ? (detailData.recommendBanner ? '是' : '否') : '-'" />
      <wd-cell title="文章内容" :value="detailData.content || '-'" />
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime) || '-'" />
    </wd-cell-group>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['promotion:article:update', 'promotion:article:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['promotion:article:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:article:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
