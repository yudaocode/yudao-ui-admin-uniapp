<!-- 客户限制配置列表页 -->
<script lang="ts" setup>
import type { CrmCustomerLimitConfigRespVO } from '@/api/crm/customer/limit-config'

import { onUnload } from '@dcloudio/uni-app'
import { computed, nextTick, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  deleteCustomerLimitConfig,
  getCustomerLimitConfigPage,
} from '@/api/crm/customer/limit-config'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { LimitConfType } from '@/utils/constants'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const dialog = useDialog()
const toast = useToast()
const { hasAccessByCodes } = useAccess()
const tabIndex = ref(0) // 当前配置类型
const list = ref<CrmCustomerLimitConfigRespVO[]>([])
const pagingRef = ref<ZPagingRef<CrmCustomerLimitConfigRespVO>>()
const deletingId = ref<number>()
const activeType = computed(() => tabIndex.value === 0 ? LimitConfType.CUSTOMER_QUANTITY_LIMIT : LimitConfType.CUSTOMER_LOCK_LIMIT)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getCustomerLimitConfigPage({
      pageNo,
      pageSize,
      type: activeType.value,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 切换配置类型 */
function handleTabChange() {
  nextTick(() => {
    handleRefresh()
  })
}

/** 新增客户限制配置 */
function handleForm() {
  uni.navigateTo({ url: `/pages-crm/customer/limit-config/form/index?type=${activeType.value}` })
}

/** 编辑客户限制配置 */
function handleEdit(item: CrmCustomerLimitConfigRespVO) {
  if (!item.id) {
    return
  }
  uni.navigateTo({ url: `/pages-crm/customer/limit-config/form/index?id=${item.id}` })
}

/** 删除客户限制配置 */
async function handleDelete(item: CrmCustomerLimitConfigRespVO) {
  if (!item.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该客户限制配置吗？',
    })
  } catch {
    return
  }
  deletingId.value = item.id
  try {
    // 发起删除
    await deleteCustomerLimitConfig(item.id)
    toast.success('删除成功')
    handleRefresh()
  } finally {
    deletingId.value = undefined
  }
}

/** 格式化配置标题 */
function formatConfigTitle(item: CrmCustomerLimitConfigRespVO) {
  return item.type === LimitConfType.CUSTOMER_QUANTITY_LIMIT ? '拥有客户数限制' : '锁定客户数限制'
}

/** 格式化适用人群（昵称，回退「全部」） */
function formatUserNames(item: CrmCustomerLimitConfigRespVO) {
  const names = (item.users || []).map(user => user.nickname).filter(Boolean)
  return names.length > 0 ? names.join('、') : '全部'
}

/** 格式化适用部门（名称，回退「全部」） */
function formatDeptNames(item: CrmCustomerLimitConfigRespVO) {
  const names = (item.depts || []).map(dept => dept.name).filter(Boolean)
  return names.length > 0 ? names.join('、') : '全部'
}

/** 初始化 */
onMounted(() => {
  uni.$on('crm:customer-limit-config:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('crm:customer-limit-config:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="客户限制配置"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 配置类型 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" shrink @change="handleTabChange">
        <wd-tab title="拥有客户数限制" />
        <wd-tab title="锁定客户数限制" />
      </wd-tabs>
    </view>

    <!-- 列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无客户限制配置"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="text-32rpx text-[#333] font-semibold">
              {{ formatConfigTitle(item) }}
            </view>
            <wd-tag type="primary" variant="plain">
              上限 {{ item.maxCount || 0 }}
            </wd-tag>
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="text-[#999]">适用人群：</text>{{ formatUserNames(item) }}
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="text-[#999]">适用部门：</text>{{ formatDeptNames(item) }}
          </view>
          <view
            v-if="item.type === LimitConfType.CUSTOMER_QUANTITY_LIMIT"
            class="mb-16rpx text-28rpx text-[#666]"
          >
            <text class="text-[#999]">成交占用：</text>{{ item.dealCountEnabled ? '是' : '否' }}
          </view>
          <view class="flex gap-16rpx">
            <wd-button v-if="hasAccessByCodes(['crm:customer-limit-config:update'])" size="small" type="primary" variant="plain" @click="handleEdit(item)">
              编辑
            </wd-button>
            <wd-button v-if="hasAccessByCodes(['crm:customer-limit-config:delete'])" size="small" type="danger" variant="plain" :loading="deletingId === item.id" @click="handleDelete(item)">
              删除
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['crm:customer-limit-config:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
