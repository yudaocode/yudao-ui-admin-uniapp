<!-- 装修模板详情页 -->
<script lang="ts" setup>
import type { DiyTemplatePropertyRespVO, DiyTemplateRespVO } from '@/api/mall/promotion/diy/template'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { deleteDiyTemplate, getDiyTemplate, getDiyTemplateProperty, useDiyTemplate } from '@/api/mall/promotion/diy/template'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { formatJson } from '@/utils/format'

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
const detailData = ref<DiyTemplateRespVO & Partial<Pick<DiyTemplatePropertyRespVO, 'property'>>>({} as DiyTemplateRespVO) // 详情数据（含装修属性）
const deleting = ref(false)
const using = ref(false) // 使用模板状态
const canUse = computed(() => !detailData.value.used && hasAccessByCodes(['promotion:diy-template:use']))

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/diy/template/index')
}

/** 加载装修模板详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    const detail = await getDiyTemplate(props.id)
    const property = await getDiyTemplateProperty(props.id)
    detailData.value = { ...detail, property: property.property ?? (detail as Partial<DiyTemplatePropertyRespVO>).property }
  } finally {
    toast.close()
  }
}

/** 编辑装修模板 */
function handleEdit() {
  uni.navigateTo({ url: `/pages-mall/promotion/diy/template/form/index?id=${props.id}` })
}

/** 使用模板 */
async function handleUse() {
  if (!props.id) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要使用该装修模板吗？' })
  } catch {
    return
  }
  using.value = true
  try {
    await useDiyTemplate(props.id)
    toast.success('使用成功')
    uni.$emit('mall:promotion-diy-template:reload')
    await getDetail()
  } finally {
    using.value = false
  }
}

/** 删除装修模板 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该装修模板吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteDiyTemplate(props.id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-diy-template:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('mall:promotion-diy-template:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-diy-template:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="装修模板详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="编号" :value="detailData.id != null ? String(detailData.id) : '-'" />
      <wd-cell title="模板名称" :value="detailData.name || '-'" />
      <wd-cell title="是否使用" :value="detailData.used != null ? (detailData.used ? '是' : '否') : '-'" />
      <wd-cell title="使用时间" :value="formatDateTime(detailData.usedTime) || '-'" />
      <wd-cell title="备注" :value="detailData.remark || '-'" />
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime) || '-'" />
    </wd-cell-group>

    <!-- 预览图 -->
    <view class="mt-24rpx bg-white p-24rpx">
      <view class="mb-16rpx text-28rpx text-[#999]">
        预览图
      </view>
      <view v-if="detailData.previewPicUrls?.length" class="flex flex-wrap gap-12rpx">
        <wd-img
          v-for="url in detailData.previewPicUrls"
          :key="url"
          :src="url"
          width="120rpx"
          height="120rpx"
          radius="8rpx"
          mode="aspectFill"
          enable-preview
        />
      </view>
      <text v-else class="text-28rpx text-[#999]">-</text>
    </view>

    <!-- 装修属性 -->
    <view class="mt-24rpx bg-white p-24rpx">
      <view class="mb-16rpx text-28rpx text-[#999]">
        装修属性
      </view>
      <view class="whitespace-pre-wrap break-all rounded-8rpx bg-[#f7f7f7] p-16rpx text-24rpx text-[#666]">
        {{ formatJson(detailData.property, '-') }}
      </view>
    </view>

    <!-- 底部操作 -->
    <view v-if="canUse || hasAccessByCodes(['promotion:diy-template:update', 'promotion:diy-template:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="canUse" class="flex-1" type="primary" :loading="using" @click="handleUse">
          使用模板
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:diy-template:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:diy-template:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
