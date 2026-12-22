<!-- 产品详情页 -->
<script lang="ts" setup>
import type { IotProductRespVO } from '@/api/iot/product/product'

import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getDeviceCount } from '@/api/iot/device/device'
import { deleteProduct, getProduct, updateProductStatus } from '@/api/iot/product/product'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DeviceTypeEnum, DICT_TYPE, ProductStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import ScriptSection from './modules/script-section.vue'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<IotProductRespVO & { deviceCount?: number }>() // 设备数量单独查询后填充
const deleting = ref(false)
const statusLoading = ref(false)
const secretVisible = ref(false)
const tabIndex = ref(0) // 当前页签：产品信息 / 数据解析
const isPublished = computed(() => detailData.value?.status === ProductStatusEnum.PUBLISHED)
const showNetType = computed(() => [DeviceTypeEnum.DEVICE, DeviceTypeEnum.GATEWAY].includes(detailData.value?.deviceType as number)) // 仅直连/网关展示联网方式
const productSecretText = computed(() => {
  if (!detailData.value?.productSecret) {
    return ''
  }
  return secretVisible.value ? detailData.value.productSecret : '******'
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-iot/product/product/index')
}

/** Tab 切换 */
function handleTabChange({ index }: { index: number }) {
  tabIndex.value = index
}

/** 加载产品详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  const data: (IotProductRespVO & { deviceCount?: number }) | null = await getProduct(props.id as number)
  if (data?.id) {
    try {
      data.deviceCount = await getDeviceCount(parseId(data.id) as number)
    } catch {
      data.deviceCount = 0 // 设备数量异常不影响产品详情展示
    }
  }
  detailData.value = data ?? undefined
}

/** 编辑产品 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-iot/product/product/form/index?id=${id}` })
}

/** 查看物模型 */
function handleThingModel() {
  uni.navigateTo({ url: `/pages-iot/thing-model/index?productId=${props.id}` })
}

/** 查看设备列表 */
function handleDeviceList() {
  if (!props.id) {
    return
  }
  uni.navigateTo({ url: `/pages-iot/device/device/index?productId=${props.id}` })
}

/** 复制文本 */
function handleCopy(text?: string) {
  if (!text) {
    return
  }
  uni.setClipboardData({
    data: text,
    success: () => toast.success('复制成功'),
  })
}

/** 发布 / 撤销发布 */
async function handleToggleStatus() {
  if (!props.id || !detailData.value || deleting.value || statusLoading.value) {
    return
  }
  const nextStatus = isPublished.value ? ProductStatusEnum.UNPUBLISHED : ProductStatusEnum.PUBLISHED
  const actionName = isPublished.value ? '撤销发布' : '发布'
  try {
    await dialog.confirm({ title: '提示', msg: `确定要${actionName}该产品吗？` })
  } catch {
    return
  }
  statusLoading.value = true
  try {
    await updateProductStatus(props.id as number, nextStatus)
    toast.success(`${actionName}成功`)
    uni.$emit('iot:product:reload')
    await getDetail()
  } finally {
    statusLoading.value = false
  }
}

/** 删除产品 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id || deleting.value || statusLoading.value || isPublished.value) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该产品吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteProduct(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('iot:product:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar title="产品详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情页签 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" shrink @change="handleTabChange">
        <wd-tab title="产品信息" />
        <wd-tab title="数据解析" />
      </wd-tabs>
    </view>

    <!-- 详情内容 -->
    <view v-show="tabIndex === 0">
      <wd-cell-group border>
        <wd-cell title="产品图标">
          <wd-img
            v-if="detailData?.icon"
            :src="detailData.icon"
            width="96rpx"
            height="96rpx"
            radius="12rpx"
            mode="aspectFill"
            enable-preview
          />
        </wd-cell>
        <wd-cell title="产品图片">
          <wd-img
            v-if="detailData?.picUrl"
            :src="detailData.picUrl"
            width="160rpx"
            height="120rpx"
            radius="12rpx"
            mode="aspectFill"
            enable-preview
          />
        </wd-cell>
        <wd-cell title="产品编号" :value="detailData?.id" />
        <wd-cell title="产品名称" :value="detailData?.name" />
        <wd-cell title="ProductKey">
          <view class="flex items-center justify-end gap-12rpx">
            <text class="min-w-0 flex-1 break-all text-right">{{ detailData?.productKey }}</text>
            <wd-button
              v-if="detailData?.productKey"
              size="small"
              type="primary"
              variant="plain"
              @click="handleCopy(detailData?.productKey)"
            >
              复制
            </wd-button>
          </view>
        </wd-cell>
        <wd-cell title="产品密钥">
          <view class="flex items-center justify-end gap-12rpx">
            <text class="min-w-0 flex-1 break-all text-right">{{ productSecretText }}</text>
            <wd-button
              v-if="detailData?.productSecret"
              size="small"
              type="primary"
              variant="plain"
              @click="secretVisible = !secretVisible"
            >
              {{ secretVisible ? '隐藏' : '显示' }}
            </wd-button>
            <wd-button
              v-if="secretVisible && detailData?.productSecret"
              size="small"
              type="primary"
              variant="plain"
              @click="handleCopy(detailData?.productSecret)"
            >
              复制
            </wd-button>
          </view>
        </wd-cell>
        <wd-cell title="产品分类" :value="detailData?.categoryName" />
        <wd-cell title="设备类型">
          <dict-tag :type="DICT_TYPE.IOT_PRODUCT_DEVICE_TYPE" :value="detailData?.deviceType" />
        </wd-cell>
        <wd-cell v-if="showNetType" title="联网方式">
          <dict-tag :type="DICT_TYPE.IOT_NET_TYPE" :value="detailData?.netType" />
        </wd-cell>
        <wd-cell title="协议类型">
          <dict-tag :type="DICT_TYPE.IOT_PROTOCOL_TYPE" :value="detailData?.protocolType" />
        </wd-cell>
        <wd-cell title="序列化类型">
          <dict-tag :type="DICT_TYPE.IOT_SERIALIZE_TYPE" :value="detailData?.serializeType" />
        </wd-cell>
        <wd-cell title="产品状态">
          <dict-tag :type="DICT_TYPE.IOT_PRODUCT_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="设备数量">
          <view class="flex items-center justify-end gap-12rpx">
            <text>{{ detailData?.deviceCount ?? 0 }}</text>
            <wd-button size="small" type="primary" variant="plain" @click="handleDeviceList">
              前往管理
            </wd-button>
          </view>
        </wd-cell>
        <wd-cell title="动态注册" :value="detailData?.registerEnabled ? '开启' : '关闭'" />
        <wd-cell title="产品描述" :value="detailData?.description" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 数据解析 -->
    <view v-if="detailData" v-show="tabIndex === 1">
      <ScriptSection :product="detailData" @refresh="getDetail" />
    </view>

    <!-- 底部操作按钮 -->
    <view v-show="tabIndex === 0" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="info" @click="handleThingModel">
          物模型
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['iot:product:update'])"
          class="flex-1"
          :type="isPublished ? 'warning' : 'success'"
          :loading="statusLoading"
          :disabled="deleting"
          @click="handleToggleStatus"
        >
          {{ isPublished ? '撤销发布' : '发布' }}
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['iot:product:update'])"
          class="flex-1"
          type="warning"
          :disabled="isPublished || deleting || statusLoading"
          @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['iot:product:delete'])"
          class="flex-1"
          type="danger"
          :loading="deleting"
          :disabled="isPublished || statusLoading"
          @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
