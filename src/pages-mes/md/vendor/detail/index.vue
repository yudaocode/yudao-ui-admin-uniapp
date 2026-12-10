<!-- 供应商详情页 -->
<script lang="ts" setup>
import type { MesMdVendorRespVO } from '@/api/mes/md/vendor'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { deleteVendor, getVendor } from '@/api/mes/md/vendor'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import VendorItemReceiptLineList from './modules/vendor-item-receipt-line-list.vue'
import VendorItemReceiptList from './modules/vendor-item-receipt-list.vue'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<MesMdVendorRespVO>()
const deleting = ref(false)
const tabTypes = ['basic', 'items', 'receipts']
const tabIndex = ref(0)
const tabType = computed(() => tabTypes[tabIndex.value])

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/md/vendor/index')
}

/** Tab 切换 */
function handleTabChange({ index }: { index: number }) {
  tabIndex.value = index
}

/** 加载供应商详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getVendor(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑供应商 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({ url: `/pages-mes/md/vendor/form/index?id=${props.id}` })
}

/** 删除供应商 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该供应商吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteVendor(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:md:vendor:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="供应商详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 标签页 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" shrink @change="handleTabChange">
        <wd-tab title="基本信息" />
        <wd-tab title="物料清单" />
        <wd-tab title="入库记录" />
      </wd-tabs>
    </view>

    <!-- 基本信息 -->
    <scroll-view v-if="tabType === 'basic'" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="供应商编码" :value="detailData?.code || '-'" />
        <wd-cell title="供应商名称" :value="detailData?.name || '-'" />
        <wd-cell title="供应商简称" :value="detailData?.nickname || '-'" />
        <wd-cell title="英文名称" :value="detailData?.englishName || '-'" />
        <wd-cell title="供应商等级">
          <dict-tag v-if="detailData?.level" :type="DICT_TYPE.MES_VENDOR_LEVEL" :value="detailData.level" /><text v-else>-</text>
        </wd-cell>
        <wd-cell title="供应商评分" :value="detailData?.score ?? '-'" />
        <wd-cell title="供应商简介" :value="detailData?.description || '-'" />
        <wd-cell title="供应商 LOGO">
          <wd-img v-if="detailData?.logo" :src="detailData.logo" width="96rpx" height="96rpx" radius="8rpx" mode="aspectFill" enable-preview />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="供应商地址" :value="detailData?.address || '-'" />
        <wd-cell title="官网地址" :value="detailData?.website || '-'" />
        <wd-cell title="邮箱地址" :value="detailData?.email || '-'" />
        <wd-cell title="供应商电话" :value="detailData?.telephone || '-'" />
        <wd-cell title="联系人1" :value="detailData?.contact1Name || '-'" />
        <wd-cell title="联系人1-电话" :value="detailData?.contact1Telephone || '-'" />
        <wd-cell title="联系人1-邮箱" :value="detailData?.contact1Email || '-'" />
        <wd-cell title="联系人2" :value="detailData?.contact2Name || '-'" />
        <wd-cell title="联系人2-电话" :value="detailData?.contact2Telephone || '-'" />
        <wd-cell title="联系人2-邮箱" :value="detailData?.contact2Email || '-'" />
        <wd-cell title="信用代码" :value="detailData?.creditCode || '-'" />
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 物料清单和入库记录 -->
    <VendorItemReceiptLineList v-if="tabType === 'items' && detailData?.id" :vendor-id="detailData.id" :show-title="false" />
    <VendorItemReceiptList v-if="tabType === 'receipts' && detailData?.id" :vendor-id="detailData.id" :show-title="false" />

    <!-- 底部操作 -->
    <view
      v-if="tabType === 'basic' && (hasAccessByCodes(['mes:md-vendor:update']) || hasAccessByCodes(['mes:md-vendor:delete']))"
      class="yd-detail-footer"
    >
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['mes:md-vendor:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:md-vendor:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
