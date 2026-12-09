<!-- 产品详情页 -->
<script lang="ts" setup>
import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { BizTypeEnum } from '@/api/crm/permission'
import { deleteProduct, getProduct } from '@/api/crm/product'
import { useAccess } from '@/hooks/useAccess'
import CrmOperateLogs from '@/pages-crm/operate-log/components/operate-log-list.vue'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatMoney } from '@/utils/format'

const props = defineProps<{ id?: number | any }>()
definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const bizType = BizTypeEnum.CRM_PRODUCT
const tabs: { key: string, title: string }[] = [
  { key: 'basic', title: '基本信息' },
  { key: 'log', title: '操作日志' },
]
const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<Record<string, any>>({})
const tabIndex = ref(0)
const deleting = ref(false)
const productId = computed(() => props.id)
const activeTab = computed(() => tabs[tabIndex.value].key)
const isPagingTab = computed(() => activeTab.value === 'log') // 操作日志 tab 用 z-paging 固定高布局
const hasFooter = computed(() => {
  switch (activeTab.value) {
    case 'log':
      return false
    case 'basic':
      return hasAccessByCodes(['crm:product:update']) || hasAccessByCodes(['crm:product:delete'])
    default:
      return false
  }
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-crm/product/index')
}

/** 加载产品详情 */
async function getDetail() {
  if (!productId.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getProduct(productId.value)
  } finally {
    toast.close()
  }
}

/** 编辑产品 */
function handleEdit() {
  uni.navigateTo({ url: `/pages-crm/product/form/index?id=${productId.value}` })
}

/** 删除产品 */
async function handleDelete() {
  if (!productId.value) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该产品吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteProduct(productId.value)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('crm:product:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('crm:product:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('crm:product:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container" :class="{ 'yd-page-container-paging': isPagingTab }">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="产品详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情分类 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" slidable="always">
        <wd-tab v-for="tab in tabs" :key="tab.key" :title="tab.title" />
      </wd-tabs>
    </view>

    <!-- 基本信息 -->
    <wd-cell-group v-if="activeTab === 'basic'" border>
      <wd-cell title="产品名称" :value="detailData.name || '-'" />
      <wd-cell title="产品编码" :value="detailData.no || '-'" />
      <wd-cell title="产品分类" :value="detailData.categoryName || '-'" />
      <wd-cell title="产品单位">
        <dict-tag v-if="detailData.unit != null && detailData.unit !== ''" :type="DICT_TYPE.CRM_PRODUCT_UNIT" :value="detailData.unit" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="价格" :value="formatMoney(detailData.price)" />
      <wd-cell title="上架状态">
        <dict-tag v-if="detailData.status != null && detailData.status !== ''" :type="DICT_TYPE.CRM_PRODUCT_STATUS" :value="detailData.status" />
        <text v-else>-</text>
      </wd-cell>
      <wd-cell title="产品描述" :value="detailData.description || '-'" />
    </wd-cell-group>

    <!-- 操作日志 -->
    <CrmOperateLogs v-else-if="activeTab === 'log' && productId" class="min-h-0 flex-1" :biz-id="productId" :biz-type="bizType" />

    <!-- 底部操作（按 tab 区分，只放当前模块的操作） -->
    <view v-if="hasFooter" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <template v-if="activeTab === 'basic'">
          <wd-button v-if="hasAccessByCodes(['crm:product:update'])" class="flex-1" type="warning" @click="handleEdit">
            编辑
          </wd-button>
          <wd-button v-if="hasAccessByCodes(['crm:product:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
            删除
          </wd-button>
        </template>
      </view>
    </view>
  </view>
</template>
