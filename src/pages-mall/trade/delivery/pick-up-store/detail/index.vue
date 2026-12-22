<!-- 自提门店详情页 -->
<script lang="ts" setup>
import type { DeliveryPickUpStoreRespVO } from '@/api/mall/trade/delivery/pick-up-store'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { parseId } from '@/utils/id'
import { bindDeliveryPickUpStore, deleteDeliveryPickUpStore, getDeliveryPickUpStore } from '@/api/mall/trade/delivery/pick-up-store'
import UserPicker from '@/components/system-select/user-picker.vue'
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
const detailData = ref<Partial<DeliveryPickUpStoreRespVO>>({})
const deleting = ref(false)
const bindStaffIds = ref<number[]>([]) // 绑定的核销员用户编号（与已绑定保持同步，打开选择器即回显）
const binding = ref(false)
const staffPickerRef = ref<InstanceType<typeof UserPicker>>() // 核销员选择器

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/trade/delivery/pick-up-store/index')
}

/** 加载详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  let data: DeliveryPickUpStoreRespVO | null
  try {
    toast.loading('加载中...')
    data = await getDeliveryPickUpStore(parseId(props.id) as number)
  } finally {
    toast.close()
  }
  if (!data) {
    detailData.value = {}
    bindStaffIds.value = []
    toast.warning('记录不存在或已删除')
    return delay(handleBack)
  }
  detailData.value = data
  // 详情 get 返回 verifyUsers（用户对象），取 id 回显已绑定核销员
  bindStaffIds.value = (detailData.value.verifyUsers || []).map(u => parseId(u.id) as number).filter(Boolean)
}

/** 编辑 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-mall/trade/delivery/pick-up-store/form/index?id=${id}` })
}

/** 删除 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该自提门店吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteDeliveryPickUpStore(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mall:delivery-pick-up-store:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 提交绑定核销员（用户选择器确定后触发） */
async function handleBindStaff() {
  binding.value = true
  try {
    await bindDeliveryPickUpStore({ id: detailData.value.id, verifyUserIds: bindStaffIds.value })
    toast.success('绑定成功')
    uni.$emit('mall:delivery-pick-up-store:reload')
    await getDetail()
  } finally {
    binding.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('mall:delivery-pick-up-store:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:delivery-pick-up-store:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="自提门店详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="门店名称" :value="detailData.name" />
      <wd-cell title="联系电话" :value="detailData.phone" />
      <wd-cell title="门店 Logo">
        <wd-img v-if="detailData.logo" :src="detailData.logo" width="112rpx" height="112rpx" radius="8rpx" mode="aspectFill" enable-preview />
      </wd-cell>
      <wd-cell title="所在地区" :value="detailData.areaName" />
      <wd-cell title="详细地址" :value="detailData.detailAddress" />
      <wd-cell title="营业开始" :value="detailData.openingTime" />
      <wd-cell title="营业结束" :value="detailData.closingTime" />
      <wd-cell title="纬度" :value="detailData.latitude" />
      <wd-cell title="经度" :value="detailData.longitude" />
      <wd-cell title="开启状态">
        <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
      </wd-cell>
      <wd-cell title="简介" :value="detailData.introduction" />
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime)" />
    </wd-cell-group>

    <!-- 底部操作 -->
    <view v-if="detailData.id && hasAccessByCodes(['trade:delivery:pick-up-store:update', 'trade:delivery:pick-up-store:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['trade:delivery:pick-up-store:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['trade:delivery:pick-up-store:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
        <!-- 绑定核销员 -->
        <view v-if="hasAccessByCodes(['trade:delivery:pick-up-store:update'])" class="flex-1">
          <wd-button class="w-full" type="primary" :loading="binding" @click="staffPickerRef?.open()">
            绑定核销员
          </wd-button>
        </view>
      </view>
    </view>

    <!-- 核销员选择 -->
    <UserPicker
      ref="staffPickerRef"
      v-model="bindStaffIds"
      title="选择核销员"
      type="checkbox"
      @confirm="handleBindStaff"
    />
  </view>
</template>
