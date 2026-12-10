<!-- 待检任务列表页 -->
<script lang="ts" setup>
import type { MesQcPendingInspectPageReqVO, MesQcPendingInspectRespVO } from '@/api/mes/qc/pending-inspect'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getPendingInspectPage } from '@/api/mes/qc/pending-inspect'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesQcTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import SearchForm from './modules/search-form.vue'

/** 待检任务（以下字段为页面带入检验单使用，后端 VO 未返回） */
type PendingInspect = MesQcPendingInspectRespVO & { workOrderCode?: string, workOrderName?: string, workstationCode?: string, processId?: number, processName?: string, batchCode?: string }

const props = defineProps<{
  sourceDocCode?: string
  qcType?: number | string
  itemId?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<PendingInspect[]>([])
const pagingRef = ref<ZPagingRef<PendingInspect>>()
const queryParams = ref<MesQcPendingInspectPageReqVO>(getInitialQuery())

interface CreateAction {
  label: string
  permission: string
  url: string
}

const createActions: Record<number, CreateAction> = {
  [MesQcTypeEnum.IQC]: {
    label: '来料检验',
    permission: 'mes:qc-iqc:create',
    url: '/pages-mes/qc/iqc/form/index',
  },
  [MesQcTypeEnum.IPQC]: {
    label: '过程检验',
    permission: 'mes:qc-ipqc:create',
    url: '/pages-mes/qc/ipqc/form/index',
  },
  [MesQcTypeEnum.OQC]: {
    label: '出货检验',
    permission: 'mes:qc-oqc:create',
    url: '/pages-mes/qc/oqc/form/index',
  },
  [MesQcTypeEnum.RQC]: {
    label: '退料检验',
    permission: 'mes:qc-rqc:create',
    url: '/pages-mes/qc/rqc/form/index',
  },
}

/** 初始查询参数 */
function getInitialQuery(): MesQcPendingInspectPageReqVO {
  return {
    sourceDocCode: props.sourceDocCode,
    qcType: (props.qcType === undefined || props.qcType === '' ? undefined : Number(props.qcType)),
    itemId: (props.itemId === undefined || props.itemId === '' ? undefined : parseId(props.itemId)),
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-statistics/mes/home/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const params = {
      ...queryParams.value,
      pageNo,
      pageSize,
    }
    const data = await getPendingInspectPage(params)
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data?: MesQcPendingInspectPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 生产信息展示 */
function getProductionText(item: PendingInspect) {
  return [
    item.taskCode ? `任务 ${item.taskCode}` : '',
    item.workstationName ? `工位 ${item.workstationName}` : '',
  ].filter(Boolean).join(' / ') || '-'
}

/** 列表唯一标识 */
function getItemKey(item: PendingInspect) {
  return `${item.sourceDocType}-${item.sourceDocId}-${item.sourceLineId}-${item.qcType}`
}

/** 获取创建动作 */
function getCreateAction(item: PendingInspect): CreateAction | undefined {
  const action = createActions[item.qcType]
  if (!action || !hasAccessByCodes([action.permission])) {
    return undefined
  }
  return action
}

/** 添加 URL 查询参数 */
function addQueryParam(params: string[], key: string, value: unknown) {
  if (value === undefined || value === null || value === '') {
    return
  }
  params.push(`${key}=${encodeURIComponent(String(value))}`)
}

/** 构造发起检验单参数 */
function buildCreateQuery(item: PendingInspect) {
  const params: string[] = []
  // 通用参数
  addQueryParam(params, 'sourceDocType', item.sourceDocType)
  addQueryParam(params, 'sourceDocId', item.sourceDocId)
  addQueryParam(params, 'sourceLineId', item.sourceLineId)
  addQueryParam(params, 'sourceDocCode', item.sourceDocCode)
  addQueryParam(params, 'itemId', item.itemId)
  addQueryParam(params, 'itemCode', item.itemCode)
  addQueryParam(params, 'itemName', item.itemName)
  addQueryParam(params, 'itemSpecification', item.specification)
  addQueryParam(params, 'unitName', item.unitName)
  addQueryParam(params, 'quantity', item.quantity)
  addQueryParam(params, 'recordTime', item.recordTime)

  // 专用参数
  if (item.qcType === MesQcTypeEnum.IQC) {
    addQueryParam(params, 'vendorId', item.vendorId)
    addQueryParam(params, 'vendorName', item.vendorName)
  }
  if (item.qcType === MesQcTypeEnum.IPQC) {
    addQueryParam(params, 'workOrderId', item.workOrderId)
    addQueryParam(params, 'workOrderCode', item.workOrderCode)
    addQueryParam(params, 'workOrderName', item.workOrderName)
    addQueryParam(params, 'workstationId', item.workstationId)
    addQueryParam(params, 'workstationCode', item.workstationCode)
    addQueryParam(params, 'workstationName', item.workstationName)
    addQueryParam(params, 'processId', item.processId)
    addQueryParam(params, 'processName', item.processName)
    addQueryParam(params, 'taskId', item.taskId)
    addQueryParam(params, 'taskCode', item.taskCode)
  }
  if (item.qcType === MesQcTypeEnum.OQC) {
    addQueryParam(params, 'clientId', item.clientId)
    addQueryParam(params, 'clientName', item.clientName)
    addQueryParam(params, 'batchCode', item.batchCode)
  }
  if (item.qcType === MesQcTypeEnum.RQC) {
    addQueryParam(params, 'batchCode', item.batchCode)
  }
  return params.join('&')
}

/** 创建检验单 */
function handleCreateInspect(item: PendingInspect) {
  const action = getCreateAction(item)
  if (!action) {
    return
  }
  const query = buildCreateQuery(item)
  uni.navigateTo({
    url: `${action.url}?${query}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mes:qc:pendinginspect:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mes:qc:pendinginspect:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="MES 待检任务管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm :initial-query="queryParams" @search="handleQuery" @reset="handleReset" />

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
      empty-view-text="暂无待检任务数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="getItemKey(item)"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-center justify-between gap-16rpx">
              <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
                {{ item.sourceDocCode || '-' }}
              </view>
              <dict-tag :type="DICT_TYPE.MES_QC_TYPE" :value="item.qcType" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">来源单据类型：</text>
              <dict-tag :type="DICT_TYPE.MES_QC_SOURCE_DOC_TYPE" :value="item.sourceDocType" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">检验类型：</text>
              <dict-tag :type="DICT_TYPE.MES_QC_TYPE" :value="item.qcType" />
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">物料编码：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.itemCode || '-' }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">物料名称：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.itemName || '-' }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">规格型号：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.specification || '-' }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">待检数量：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.quantity ?? '-' }} {{ item.unitName || '' }}</text>
            </view>
            <view v-if="item.vendorName" class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">供应商：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.vendorName }}</text>
            </view>
            <view v-if="item.clientName" class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">客户：</text>
              <text class="min-w-0 flex-1 truncate">{{ item.clientName }}</text>
            </view>
            <view v-if="item.workstationName || item.taskCode" class="mb-12rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">生产信息：</text>
              <text class="min-w-0 flex-1 truncate">{{ getProductionText(item) }}</text>
            </view>
            <view v-if="item.recordTime" class="mb-16rpx flex items-center text-28rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">业务时间：</text>
              <text class="min-w-0 flex-1 truncate">{{ formatDateTime(item.recordTime) || '-' }}</text>
            </view>
            <view v-if="getCreateAction(item)" class="flex justify-end border-t border-t-[#f0f0f0] pt-20rpx">
              <wd-button size="small" type="primary" @click="handleCreateInspect(item)">
                {{ getCreateAction(item)?.label }}
              </wd-button>
            </view>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
