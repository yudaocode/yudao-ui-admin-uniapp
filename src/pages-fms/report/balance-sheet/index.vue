<!-- 资产负债表查询页 -->
<script lang="ts" setup>
import type { FmsBalanceSheetRowRespVO } from '@/api/fms/report'
import type { ReportDisplayRow } from '@/pages-fms/report/components/row-list.vue'

import { getBalanceSheet } from '@/api/fms/report'
import AccountSetSwitch from '@/components/fms-account-set/account-set-switch.vue'
import { useAccess } from '@/hooks/useAccess'
import ReportPeriodBar from '@/pages-fms/report/components/period-bar.vue'
import ReportRowList from '@/pages-fms/report/components/row-list.vue'
import { useFmsStore } from '@/store/fms'
import { navigateBackPlus } from '@/utils'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const fmsStore = useFmsStore()

const loading = ref(false)
const list = ref<FmsBalanceSheetRowRespVO[]>([])
const queryParams = reactive({
  startMonth: '',
  endMonth: '',
})

const assetRows = computed<ReportDisplayRow[]>(() =>
  list.value
    .filter(row => row.assetName)
    .map(row => ({
      key: `asset-${row.rowId}`,
      name: row.assetName,
      rowNo: row.assetRowNo,
      level: row.assetLevel,
      bold: !row.assetEditable && !!row.assetRowNo,
      primaryAmount: row.assetClosingAmount,
      secondaryAmount: row.assetOpeningAmount,
    })),
) // 资产侧展示行：小计 / 合计行（不可编辑且有行次）加粗
const liabilityRows = computed<ReportDisplayRow[]>(() =>
  list.value
    .filter(row => row.liabilityName)
    .map(row => ({
      key: `liability-${row.rowId}`,
      name: row.liabilityName,
      rowNo: row.liabilityRowNo,
      level: row.liabilityLevel,
      bold: !row.liabilityEditable && !!row.liabilityRowNo,
      primaryAmount: row.liabilityClosingAmount,
      secondaryAmount: row.liabilityOpeningAmount,
    })),
) // 负债和所有者权益侧展示行

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 期间筛选查询 */
function handleQuery(value: { startMonth: string, endMonth: string }) {
  Object.assign(queryParams, value)
  handleRefresh()
}

/** 刷新资产负债表 */
async function handleRefresh() {
  const accountSetId = fmsStore.accountSet?.id
  if (!accountSetId || !queryParams.endMonth) {
    list.value = []
    return
  }
  loading.value = true
  try {
    list.value = await getBalanceSheet(accountSetId, queryParams.startMonth, queryParams.endMonth)
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await fmsStore.loadAccountSetList()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="资产负债表"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <template v-if="hasAccessByCodes(['fms:report:balance-sheet:query'])">
      <!-- 账套切换 -->
      <view class="p-24rpx pb-0">
        <AccountSetSwitch />
      </view>
      <template v-if="fmsStore.accountSet">
        <!-- 期间筛选 -->
        <view class="p-24rpx pb-0">
          <ReportPeriodBar @query="handleQuery" />
        </view>

        <!-- 报表内容 -->
        <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
          <view class="p-24rpx space-y-24rpx">
            <!-- 加载状态 -->
            <view
              v-if="loading"
              class="rounded-12rpx bg-white py-64rpx text-center text-26rpx text-[#999] shadow-sm"
            >
              <wd-loading size="32rpx" />
              <view class="mt-12rpx">
                正在加载报表数据
              </view>
            </view>

            <template v-else>
              <!-- 资产 -->
              <view>
                <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
                  资产
                </view>
                <ReportRowList :rows="assetRows" primary-label="期末余额" secondary-label="年初余额" />
              </view>

              <!-- 负债和所有者权益 -->
              <view>
                <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
                  负债和所有者权益
                </view>
                <ReportRowList :rows="liabilityRows" primary-label="期末余额" secondary-label="年初余额" />
              </view>
            </template>
          </view>
          <view class="h-40rpx" />
        </scroll-view>
      </template>
    </template>
  </view>
</template>
