<!-- 客户详情页 -->
<script lang="ts" setup>
import type { MesMdClientRespVO } from '@/api/mes/md/client'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { deleteClient, getClient } from '@/api/mes/md/client'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import ClientProductSalesLineList from './modules/client-product-sales-line-list.vue'
import ClientProductSalesList from './modules/client-product-sales-list.vue'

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
const detailData = ref<MesMdClientRespVO>()
const deleting = ref(false)
const tabTypes = ['basic', 'products', 'sales']
const tabIndex = ref(0)
const tabType = computed(() => tabTypes[tabIndex.value])

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/md/client/index')
}

/** Tab 切换 */
function handleTabChange({ index }: { index: number }) {
  tabIndex.value = index
}

/** 加载客户详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getClient(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑客户 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({ url: `/pages-mes/md/client/form/index?id=${props.id}` })
}

/** 删除客户 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该客户吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteClient(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:md:client:reload')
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
    <wd-navbar title="客户详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 标签页 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" shrink @change="handleTabChange">
        <wd-tab title="基本信息" />
        <wd-tab title="产品清单" />
        <wd-tab title="出库记录" />
      </wd-tabs>
    </view>

    <!-- 基本信息 -->
    <scroll-view v-if="tabType === 'basic'" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="客户编码" :value="detailData?.code || '-'" />
        <wd-cell title="客户名称" :value="detailData?.name || '-'" />
        <wd-cell title="客户简称" :value="detailData?.nickname || '-'" />
        <wd-cell title="英文名称" :value="detailData?.englishName || '-'" />
        <wd-cell title="客户类型">
          <dict-tag v-if="detailData?.type != null" :type="DICT_TYPE.MES_CLIENT_TYPE" :value="detailData.type" /><text v-else>-</text>
        </wd-cell>
        <wd-cell title="客户简介" :value="detailData?.description || '-'" />
        <wd-cell title="客户 LOGO">
          <wd-img v-if="detailData?.logo" :src="detailData.logo" width="96rpx" height="96rpx" radius="8rpx" mode="aspectFill" enable-preview />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="客户地址" :value="detailData?.address || '-'" />
        <wd-cell title="官网地址" :value="detailData?.website || '-'" />
        <wd-cell title="邮箱地址" :value="detailData?.email || '-'" />
        <wd-cell title="客户电话" :value="detailData?.telephone || '-'" />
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

    <!-- 产品清单和出库记录 -->
    <ClientProductSalesLineList v-if="tabType === 'products' && detailData?.id" :client-id="detailData.id" :show-title="false" />
    <ClientProductSalesList v-if="tabType === 'sales' && detailData?.id" :client-id="detailData.id" :show-title="false" />

    <!-- 底部操作 -->
    <view
      v-if="tabType === 'basic' && (hasAccessByCodes(['mes:md-client:update']) || hasAccessByCodes(['mes:md-client:delete']))"
      class="yd-detail-footer"
    >
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['mes:md-client:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:md-client:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
