<!-- 设备 OPC UA 配置页（只读） -->
<script lang="ts" setup>
import type { IotDeviceOpcUaConfigRespVO } from '@/api/iot/device/opcua/config'
import type { IotDeviceOpcUaPointPageReqVO, IotDeviceOpcUaPointRespVO } from '@/api/iot/device/opcua/point'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, reactive, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getDevice } from '@/api/iot/device/device'
import { getDeviceOpcUaConfig } from '@/api/iot/device/opcua/config'
import { getDeviceOpcUaPointPage } from '@/api/iot/device/opcua/point'
import { getProduct } from '@/api/iot/product/product'
import { useAccess } from '@/hooks/useAccess'
import { delay, getTopPopupModalStyle, getTopPopupStyle, navigateBackPlus } from '@/utils'
import { DICT_TYPE, getIotOptionLabel, OpcUaAuthTypeEnum, OpcUaAuthTypeOptions, OpcUaCollectModeOptions, OpcUaSecurityModeEnum, ProtocolTypeEnum } from '@/utils/constants'
import { parseId } from '@/utils/id'

const props = defineProps<{ deviceId?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const isOpcUaDevice = ref(false) // 权限和产品协议校验通过后才加载配置和点位
const opcUaConfig = ref<IotDeviceOpcUaConfigRespVO | null>() // 连接配置
const pointList = ref<IotDeviceOpcUaPointRespVO[]>([])
const pagingRef = ref<ZPagingRef<IotDeviceOpcUaPointRespVO>>()
const visible = ref(false)
const collectModeSearchPickerRef = ref<YdSearchPickerExpose>()
const queryParams = ref<IotDeviceOpcUaPointPageReqVO>({})
const formData = reactive({
  nodeId: undefined as string | undefined,
  collectMode: undefined as number | undefined,
})
const isUnsupportedConfig = computed(() => !!opcUaConfig.value?.id
  && (opcUaConfig.value.authType !== OpcUaAuthTypeEnum.USERNAME
    || opcUaConfig.value.securityPolicy === 'None'
    || opcUaConfig.value.securityMode !== OpcUaSecurityModeEnum.SIGN_AND_ENCRYPT)) // 历史配置：匿名认证、None 安全策略或非 SignAndEncrypt 模式
const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.nodeId) {
    conditions.push(`NodeId:${formData.nodeId}`)
  }
  if (formData.collectMode !== undefined) {
    conditions.push(`采集方式:${collectModeSearchPickerRef.value?.format(formData.collectMode) || formData.collectMode}`)
  }
  return conditions.length ? conditions.join(' | ') : '搜索 OPC UA 点位'
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus(`/pages-iot/device/device/detail/index?id=${props.deviceId}`)
}

/** 加载连接配置 */
async function getDetail() {
  const deviceId = parseId(props.deviceId)
  if (!deviceId || !hasAccessByCodes(['iot:device:query']) || !hasAccessByCodes(['iot:product:query'])) {
    return
  }
  const device = await getDevice(deviceId)
  if (!device) {
    toast.warning('设备不存在或已删除')
    // 设备已不存在，无上一页时回到设备列表，不进入该设备详情
    return delay(() => navigateBackPlus('/pages-iot/device/device/index'))
  }
  if (!device.productId) {
    return
  }
  const product = await getProduct(device.productId)
  if (product?.protocolType !== ProtocolTypeEnum.OPC_UA_CLIENT) {
    return
  }
  isOpcUaDevice.value = true
  opcUaConfig.value = await getDeviceOpcUaConfig(deviceId)
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  const deviceId = parseId(props.deviceId)
  if (!deviceId) {
    pagingRef.value?.completeByTotal([], 0)
    return
  }
  try {
    const data = await getDeviceOpcUaPointPage({
      ...queryParams.value,
      deviceId,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  queryParams.value = {
    nodeId: formData.nodeId || undefined,
    collectMode: formData.collectMode,
  }
  pagingRef.value?.reload()
}

/** 重置按钮操作 */
function handleReset() {
  formData.nodeId = undefined
  formData.collectMode = undefined
  handleSearch()
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="OPC UA 配置" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 连接配置 -->
    <view v-if="isOpcUaDevice" class="p-24rpx pb-0">
      <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
        连接配置
      </view>
      <view v-if="isUnsupportedConfig" class="mb-16rpx rounded-12rpx bg-[#fdf6ec] p-20rpx text-24rpx text-[#e6a23c]">
        当前配置不受支持：OPC UA Client 只支持用户名认证（非 None 安全策略 + SignAndEncrypt），网关会拒绝该设备，请在电脑端修改
      </view>
      <wd-cell-group border>
        <wd-cell title="端点地址" :value="opcUaConfig?.endpointUrl" />
        <wd-cell title="安全策略" :value="opcUaConfig?.securityPolicy" />
        <wd-cell title="安全模式" :value="opcUaConfig?.securityMode" />
        <wd-cell title="认证方式" :value="getIotOptionLabel(OpcUaAuthTypeOptions, opcUaConfig?.authType)" />
        <wd-cell title="凭据别名" :value="opcUaConfig?.credentialAlias" />
        <wd-cell title="请求超时" :value="opcUaConfig?.timeout ? `${opcUaConfig.timeout} ms` : ''" />
        <wd-cell title="重试间隔" :value="opcUaConfig?.retryInterval ? `${opcUaConfig.retryInterval} ms` : ''" />
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="opcUaConfig?.status" />
        </wd-cell>
      </wd-cell-group>
    </view>

    <!-- 搜索 -->
    <view v-if="isOpcUaDevice" class="p-24rpx pb-0" @click="visible = true">
      <wd-search :placeholder="placeholder" hide-cancel disabled />
    </view>
    <view v-if="isOpcUaDevice" class="px-24rpx pt-8rpx text-24rpx text-[#999]">
      连接配置和点位的编辑请在电脑端管理后台操作
    </view>

    <!-- 搜索弹窗 -->
    <wd-popup v-model="visible" position="top" :custom-style="getTopPopupStyle()" :modal-style="getTopPopupModalStyle()" @close="visible = false">
      <view class="yd-search-form-container">
        <view class="yd-search-form-item">
          <view class="yd-search-form-label">
            NodeId
          </view>
          <wd-input v-model="formData.nodeId" placeholder="请输入 NodeId" clearable />
        </view>
        <yd-search-picker
          ref="collectModeSearchPickerRef"
          v-model="formData.collectMode"
          label="采集方式"
          :columns="OpcUaCollectModeOptions"
          all-option
        />
        <view class="yd-search-form-actions">
          <wd-button class="flex-1" variant="plain" @click="handleReset">
            重置
          </wd-button>
          <wd-button class="flex-1" type="primary" @click="handleSearch">
            搜索
          </wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 点位列表 -->
    <z-paging v-if="isOpcUaDevice" ref="pagingRef" v-model="pointList" :fixed="false" class="min-h-0 flex-1" :default-page-size="10" :refresher-enabled="true" :inside-more="true" :loading-more-default-as-loading="true" empty-view-text="暂无 OPC UA 点位" @query="queryList">
      <view class="p-24rpx">
        <view v-for="item in pointList" :key="item.id" class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
          <view class="mb-16rpx flex items-center justify-between gap-16rpx">
            <view v-if="item.thingModelValid" class="min-w-0 flex-1 text-32rpx text-[#333] font-semibold">
              {{ item.name }}
            </view>
            <view v-else class="min-w-0 flex-1 text-32rpx text-[#f56c6c] font-semibold">
              物模型已失效
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view v-if="item.thingModelValid" class="mb-12rpx text-26rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">标识符：</text>{{ item.identifier }}
          </view>
          <view v-else class="mb-12rpx text-24rpx text-[#999]">
            物模型属性已删除或不再是属性，网关会跳过该点位
          </view>
          <view class="mb-12rpx break-all text-26rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">NodeId：</text>{{ item.nodeId }}
          </view>
          <view v-if="item.nodeId?.startsWith('ns=')" class="mb-12rpx text-24rpx text-[#e6a23c]">
            ns= 索引可能随服务端重启变化，建议改为 nsu= 写法
          </view>
          <view class="mb-12rpx text-26rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">采集方式：</text>{{ getIotOptionLabel(OpcUaCollectModeOptions, item.collectMode) }}
          </view>
          <view class="mb-12rpx text-26rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">采集间隔：</text>{{ item.collectInterval ? `${item.collectInterval} ms` : '' }}
          </view>
          <view class="text-26rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">读写：</text>{{ item.writable ? '可写' : '只读' }}
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
