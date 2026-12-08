<script lang="ts" setup>
import type { BillItem, HouseAr, ReceiptItem } from '@/api/property/finance'
import dayjs from 'dayjs'
import { computed, ref } from 'vue'
import { propertyCommandKey } from '@/api/property/common'
import { getBills, getHouseArPage, getReceipts, quickCollect } from '@/api/property/finance'
import { toLoginPage } from '@/utils/toLoginPage'
import StaffTabbar from '../components/staff-tabbar.vue'
import { usePropertyContext } from '../composables/usePropertyContext'

defineOptions({ name: 'PropertyStaffFinance' })

definePage({
  excludeLoginPath: true,
  style: {
    navigationBarTitleText: '财务收费',
    navigationBarBackgroundColor: '#FFFFFF',
    navigationBarTextStyle: 'black',
    backgroundColor: '#F5F7FA',
  },
})

const {
  tokenStore,
  ctxLoading,
  ctxError,
  employeeId,
  employeeName,
  projects,
  projectId,
  activeProject,
  loadContext,
  pickProject,
} = usePropertyContext()

const activeTab = ref<'collect' | 'receipts'>('collect')
const requestedHouseId = ref('')
const searchMode = ref<'houseCode' | 'ownerName'>('houseCode')
const searchKeyword = ref('')

const loadingHouses = ref(false)
const loadingBills = ref(false)
const loadingReceipts = ref(false)
const pageError = ref('')

const houses = ref<HouseAr[]>([])
const housesPageNo = ref(1)
const housesTotal = ref(0)
const loadingMoreHouses = ref(false)
const selectedHouse = ref<HouseAr | null>(null)
const housePickerOpen = ref(false)

const bills = ref<BillItem[]>([])
const checkedIds = ref<string[]>([])
const receipts = ref<ReceiptItem[]>([])
const receiptsPageNo = ref(1)
const receiptsTotal = ref(0)
const loadingMoreReceipts = ref(false)

const payMethods = [
  { key: 'WECHAT' as const, label: '微信' },
  { key: 'CASH' as const, label: '现金' },
  { key: 'BANK_TRANSFER' as const, label: '转账' },
  { key: 'ALIPAY' as const, label: '支付宝' },
]
const payMethod = ref<'ALIPAY' | 'BANK_TRANSFER' | 'CASH' | 'WECHAT'>('WECHAT')
const collecting = ref(false)
const collectCommandKey = ref(propertyCommandKey())

function money(val: number | string | undefined): string {
  const n = Number(val || 0)
  return Number.isNaN(n) ? '0.00' : n.toFixed(2)
}

function isBillOverdue(bill: BillItem): boolean {
  if (!bill.dueDate)
    return false
  return dayjs(bill.dueDate).isBefore(dayjs(), 'day')
}

const unpaidTotal = computed(() =>
  bills.value.reduce((sum, b) => sum + Number(b.outstandingAmount || 0), 0),
)

const overdueTotal = computed(() =>
  bills.value
    .filter(isBillOverdue)
    .reduce((sum, b) => sum + Number(b.outstandingAmount || 0), 0),
)

const selectedCount = computed(() => checkedIds.value.length)

const selectedTotal = computed(() =>
  bills.value
    .filter(b => checkedIds.value.includes(b.id))
    .reduce((sum, b) => sum + Number(b.outstandingAmount || 0), 0),
)

async function loadHouseBills(house: HouseAr) {
  if (!projectId.value)
    return
  loadingBills.value = true
  pageError.value = ''
  try {
    const res = await getBills(projectId.value, {
      houseId: house.houseId,
      pushed: 'YES',
      pageNo: 1,
      pageSize: 100,
    })
    const openBills = (res.list || []).filter(
      b => ['UNPAID', 'PARTIAL'].includes(b.status) && Number(b.outstandingAmount || 0) > 0,
    )
    bills.value = openBills
    checkedIds.value = openBills.map(b => b.id)
    collectCommandKey.value = propertyCommandKey()
  } catch (err: any) {
    pageError.value = err?.msg || err?.message || '加载房屋账单失败'
    bills.value = []
    checkedIds.value = []
  } finally {
    loadingBills.value = false
  }
}

async function loadHouses(preferHouseId?: string, append = false) {
  if (!projectId.value)
    return
  if (append) {
    if (loadingMoreHouses.value || houses.value.length >= housesTotal.value)
      return
    loadingMoreHouses.value = true
  } else {
    loadingHouses.value = true
    housesPageNo.value = 1
  }
  pageError.value = ''
  try {
    const nextPage = append ? housesPageNo.value + 1 : 1
    const kw = searchKeyword.value.trim()
    const res = await getHouseArPage(projectId.value, {
      houseId: !kw && preferHouseId ? preferHouseId : undefined,
      houseCode: searchMode.value === 'houseCode' && kw ? kw : undefined,
      ownerName: searchMode.value === 'ownerName' && kw ? kw : undefined,
      pageNo: nextPage,
      pageSize: 30,
    })
    let list = res.list || []
    let totalCount = res.total ?? list.length
    if (!append && !kw && preferHouseId && list.length === 0) {
      const fallback = await getHouseArPage(projectId.value, { pageNo: 1, pageSize: 30 })
      list = fallback.list || []
      totalCount = fallback.total ?? list.length
    }
    houses.value = append ? [...houses.value, ...list] : list
    housesTotal.value = totalCount
    housesPageNo.value = nextPage
    if (!append) {
      const target = (preferHouseId && list.find(h => h.houseId === preferHouseId))
        ?? list.find(h => Number(h.outstanding || 0) > 0)
        ?? list[0]
        ?? null
      selectedHouse.value = target
      if (target) {
        await loadHouseBills(target)
      } else {
        bills.value = []
        checkedIds.value = []
      }
    }
  } catch (err: any) {
    pageError.value = err?.msg || err?.message || '加载收费房屋列表失败'
    if (!append) {
      houses.value = []
      selectedHouse.value = null
      bills.value = []
    }
  } finally {
    loadingHouses.value = false
    loadingMoreHouses.value = false
  }
}

async function loadReceiptsList(append = false) {
  if (!projectId.value)
    return
  if (append) {
    if (loadingMoreReceipts.value || receipts.value.length >= receiptsTotal.value)
      return
    loadingMoreReceipts.value = true
  } else {
    loadingReceipts.value = true
    receiptsPageNo.value = 1
  }
  pageError.value = ''
  try {
    const nextPage = append ? receiptsPageNo.value + 1 : 1
    const res = await getReceipts(projectId.value, { pageNo: nextPage, pageSize: 20 })
    const list = res.list || []
    receipts.value = append ? [...receipts.value, ...list] : list
    receiptsTotal.value = res.total ?? receipts.value.length
    receiptsPageNo.value = nextPage
  } catch (err: any) {
    pageError.value = err?.msg || err?.message || '加载收款记录失败'
    if (!append)
      receipts.value = []
  } finally {
    loadingReceipts.value = false
    loadingMoreReceipts.value = false
  }
}

async function initAndLoad() {
  const ctx = await loadContext()
  if (!ctx || !projectId.value)
    return
  if (activeTab.value === 'receipts') {
    await loadReceiptsList()
  } else {
    await loadHouses(requestedHouseId.value || undefined)
  }
}

onLoad((options: Record<string, string> | undefined) => {
  if (options?.tab === 'receipts')
    activeTab.value = 'receipts'
  if (options?.houseId)
    requestedHouseId.value = options.houseId
})

onShow(() => {
  void initAndLoad()
})

function onPickProject() {
  pickProject(() => {
    requestedHouseId.value = ''
    void initAndLoad()
  })
}

function switchMainTab(tab: 'collect' | 'receipts') {
  if (activeTab.value === tab)
    return
  activeTab.value = tab
  if (tab === 'receipts') {
    void loadReceiptsList()
  } else {
    void loadHouses(selectedHouse.value?.houseId || requestedHouseId.value || undefined)
  }
}

function selectHouse(house: HouseAr) {
  selectedHouse.value = house
  housePickerOpen.value = false
  void loadHouseBills(house)
}

function toggleBill(id: string) {
  const idx = checkedIds.value.indexOf(id)
  if (idx >= 0)
    checkedIds.value.splice(idx, 1)
  else
    checkedIds.value.push(id)
}

async function submitCollect() {
  if (collecting.value || selectedTotal.value <= 0 || checkedIds.value.length === 0)
    return
  const selectedBills = bills.value.filter(b => checkedIds.value.includes(b.id))
  const totalStr = money(selectedTotal.value)
  const receiverId = employeeId.value
  if (!receiverId) {
    uni.showToast({ title: '缺少当前员工ID，无法发起线下收款', icon: 'none' })
    return
  }

  collecting.value = true
  try {
    const res = await quickCollect(
      projectId.value,
      {
        bills: selectedBills.map(b => ({
          billId: b.id,
          amount: money(b.outstandingAmount),
        })),
        payments: [
          {
            settlementMode: 'OFFLINE',
            paymentMethod: payMethod.value,
            amount: totalStr,
            receivedBy: receiverId,
          },
        ],
        payerName: selectedHouse.value?.payerName || undefined,
      },
      collectCommandKey.value,
    )
    uni.showToast({ title: `收款成功 ${res.receipt.receiptNo}`, icon: 'success' })
    collectCommandKey.value = propertyCommandKey()
    await loadHouses(selectedHouse.value?.houseId)
  } catch {
    /* 拦截器已提示 */
  } finally {
    collecting.value = false
  }
}
</script>

<template>
  <view class="prop-page">
    <view class="content" :class="{ 'with-footer': activeTab === 'collect' && bills.length > 0 }">
      <view v-if="ctxError" class="prop-state-card">
        <view class="state-title">
          {{ ctxError }}
        </view>
        <view v-if="!tokenStore.hasLogin" class="prop-btn primary state-btn" @click="toLoginPage()">
          前往登录
        </view>
        <view v-else class="prop-btn primary state-btn" @click="initAndLoad()">
          重新加载
        </view>
      </view>

      <view v-else-if="ctxLoading && !activeProject" class="prop-state-card">
        <text>正在加载收费上下文...</text>
      </view>

      <template v-else>
        <!-- 顶部项目与角色 -->
        <view class="prop-topbar">
          <view class="project-chip" @click="onPickProject">
            <text class="project-chip-text">{{ activeProject?.name || '选择项目' }}</text>
            <view v-if="projects.length > 1" class="i-lucide-chevron-down ic-25" />
          </view>
          <view class="staff-chip">
            <text>{{ employeeName || '收费员' }}</text>
          </view>
        </view>

        <!-- 业务模式切换 -->
        <view class="mode-switch">
          <view
            class="mode-item"
            :class="{ active: activeTab === 'collect' }"
            @click="switchMainTab('collect')"
          >
            房屋收费
          </view>
          <view
            class="mode-item"
            :class="{ active: activeTab === 'receipts' }"
            @click="switchMainTab('receipts')"
          >
            收款记录
          </view>
        </view>

        <view v-if="pageError" class="prop-state-card">
          <view class="state-title">
            {{ pageError }}
          </view>
          <view class="prop-btn primary state-btn" @click="initAndLoad()">
            重新加载
          </view>
        </view>

        <!-- 房屋收费 Tab -->
        <template v-else-if="activeTab === 'collect'">
          <view class="prop-search">
            <view
              class="field-tag"
              @click="searchMode = searchMode === 'houseCode' ? 'ownerName' : 'houseCode'"
            >
              <text>{{ searchMode === 'houseCode' ? '房号' : '业主' }}</text>
              <view class="i-lucide-chevron-down ic-21" />
            </view>
            <input
              v-model="searchKeyword"
              class="search-input"
              :placeholder="searchMode === 'houseCode' ? '输入房号检索' : '输入业主姓名检索'"
              confirm-type="search"
              @confirm="loadHouses()"
            >
            <view class="search-action" @click="loadHouses()">
              查询
            </view>
          </view>

          <view v-if="loadingHouses" class="prop-state-card">
            <text>正在检索房屋欠费信息...</text>
          </view>

          <view v-else-if="!selectedHouse" class="prop-state-card">
            <view class="state-title">
              未查询到匹配房屋
            </view>
            <view class="state-desc">
              请更换房号或业主姓名重新查询
            </view>
          </view>

          <template v-else>
            <!-- 房屋摘要 -->
            <view class="prop-card room-summary">
              <view class="prop-row prop-between">
                <view class="room-name">
                  <text class="room-no">{{ selectedHouse.houseCode }}</text>
                  <text class="room-unit">
                    {{ [selectedHouse.buildingName, selectedHouse.unitName].filter(Boolean).join(' ') }}
                  </text>
                </view>
                <view class="pill" :class="selectedHouse.overdue ? 'red' : Number(selectedHouse.outstanding) > 0 ? 'amber' : 'teal'">
                  {{ selectedHouse.overdue ? '含逾期' : Number(selectedHouse.outstanding) > 0 ? '待缴费' : '已结清' }}
                </view>
              </view>
              <view class="prop-row prop-between room-owner">
                <text>缴费人：{{ selectedHouse.payerName || '未登记住户' }}</text>
                <view v-if="houses.length > 1" class="text-action" @click="housePickerOpen = true">
                  <text>更换房屋 ({{ houses.length }})</text>
                  <view class="i-lucide-chevron-right ic-25" />
                </view>
              </view>
            </view>

            <!-- 汇总条 -->
            <view class="finance-total">
              <view class="prop-row prop-between">
                <text class="total-label">未缴合计</text>
                <text class="total-amount">¥{{ money(unpaidTotal) }}</text>
              </view>
              <view v-if="overdueTotal > 0" class="overdue-line">
                <view class="i-lucide-circle-alert ic-25" />
                <text>其中逾期账单 ¥{{ money(overdueTotal) }}</text>
              </view>
            </view>

            <view v-if="loadingBills" class="prop-state-card">
              <text>正在加载未结清账单...</text>
            </view>

            <view v-else-if="bills.length === 0" class="prop-state-card">
              <view class="state-title">
                该房屋当前无待缴账单
              </view>
              <view class="state-desc">
                可点击上方「更换房屋」选择其他欠费房屋
              </view>
            </view>

            <template v-else>
              <view class="bills-section">
                <view class="prop-section-title">
                  <text class="title-text">未结清账单</text>
                  <view class="more">
                    已选 {{ selectedCount }} / {{ bills.length }} 笔
                  </view>
                </view>

                <view class="bills">
                  <view
                    v-for="bill in bills"
                    :key="bill.id"
                    class="bill"
                    @click="toggleBill(bill.id)"
                  >
                    <view class="checkbox" :class="{ checked: checkedIds.includes(bill.id) }">
                      <text v-if="checkedIds.includes(bill.id)">✓</text>
                    </view>
                    <view class="bill-main">
                      <view class="prop-row prop-between">
                        <view class="bill-name">
                          {{ bill.chargeItemNames || '物业账单' }}
                        </view>
                        <view class="bill-amount">
                          ¥{{ money(bill.outstandingAmount) }}
                        </view>
                      </view>
                      <view class="bill-period">
                        {{ bill.billNo }} · 账期 {{ bill.period }}
                        <text v-if="bill.dueDate"> · 截止 {{ bill.dueDate }}</text>
                      </view>
                      <view class="bill-status" :class="isBillOverdue(bill) ? 'red-text' : 'muted'">
                        {{ isBillOverdue(bill) ? '已逾期' : '待缴' }}
                        <text v-if="bill.parkingCode"> · 车位 {{ bill.parkingCode }}</text>
                      </view>
                    </view>
                  </view>
                </view>
              </view>

              <!-- 收款方式 -->
              <view class="prop-card payment-method">
                <text class="pm-label">收款方式</text>
                <view class="segments">
                  <view
                    v-for="m in payMethods"
                    :key="m.key"
                    class="segment"
                    :class="{ selected: payMethod === m.key }"
                    @click="payMethod = m.key"
                  >
                    {{ m.label }}
                  </view>
                </view>
              </view>
            </template>
          </template>
        </template>

        <!-- 收款记录 Tab -->
        <template v-else>
          <view v-if="loadingReceipts" class="prop-state-card">
            <text>正在加载收款记录...</text>
          </view>
          <view v-else-if="receipts.length === 0" class="prop-state-card">
            <view class="state-title">
              当前项目暂无收款记录
            </view>
          </view>
          <view v-else class="receipt-list">
            <view v-for="rc in receipts" :key="rc.id" class="prop-card receipt-card">
              <view class="prop-row prop-between">
                <text class="eyebrow">{{ rc.receiptNo }}</text>
                <text class="pill cobalt">{{ rc.paymentMethods || '线下收款' }}</text>
              </view>
              <view class="prop-row prop-between rc-main">
                <view>
                  <view class="rc-house">
                    {{ rc.houseCode || rc.houseName || '车位/其他' }} · {{ rc.payerName || '住户' }}
                  </view>
                  <view class="rc-sub">
                    {{ rc.chargeItemNames || '账单核销' }}
                  </view>
                </view>
                <view class="rc-amount">
                  ¥{{ money(rc.amount) }}
                </view>
              </view>
              <view class="rc-footer">
                <text>收款人：{{ rc.receiverName || '员工' }}</text>
                <text>{{ rc.receivedAt ? dayjs(rc.receivedAt).format('MM-DD HH:mm') : '' }}</text>
              </view>
            </view>
            <view v-if="receipts.length < receiptsTotal" class="prop-btn secondary" @click="loadReceiptsList(true)">
              {{ loadingMoreReceipts ? '加载中...' : `加载更多 (${receipts.length}/${receiptsTotal})` }}
            </view>
          </view>
        </template>
      </template>
    </view>

    <!-- 底部结算栏（位于底栏上方） -->
    <view v-if="!ctxError && !pageError && activeTab === 'collect' && bills.length > 0" class="prop-footer checkout above-tabbar">
      <view class="prop-row prop-between checkout-top">
        <view class="receivable">
          <text>本次实收</text>
          <text class="discount"> · 已选 {{ selectedCount }} 笔</text>
        </view>
        <view class="receivable-amount">
          ¥{{ money(selectedTotal) }}
        </view>
      </view>
      <view
        class="prop-btn primary"
        :class="{ disabled: collecting || selectedTotal <= 0 }"
        @click="submitCollect"
      >
        <view class="i-lucide-scan-line ic-33" />
        <text>{{ collecting ? '收款核销中...' : `确认收款 ¥${money(selectedTotal)}` }}</text>
      </view>
    </view>

    <!-- 更换房屋弹层 -->
    <view v-if="housePickerOpen" class="prop-sheet-mask" @click.self="housePickerOpen = false">
      <scroll-view scroll-y class="prop-sheet-panel">
        <view class="prop-row prop-between sheet-head">
          <text class="sheet-title">选择收费房屋</text>
          <text class="text-action" @click="housePickerOpen = false">关闭</text>
        </view>
        <view
          v-for="h in houses"
          :key="h.houseId"
          class="house-option"
          :class="{ active: selectedHouse?.houseId === h.houseId }"
          @click="selectHouse(h)"
        >
          <view>
            <view class="house-title">
              {{ h.houseCode }}
              <text class="muted"> · {{ [h.buildingName, h.unitName].filter(Boolean).join(' ') }}</text>
            </view>
            <view class="house-sub">
              {{ h.payerName || '未登记住户' }} · {{ h.billCount }} 笔未清
            </view>
          </view>
          <view class="house-ar" :class="{ 'red-text': h.overdue }">
            ¥{{ money(h.outstanding) }}
          </view>
        </view>
        <view v-if="houses.length < housesTotal" class="prop-btn secondary more-houses" @click="loadHouses(undefined, true)">
          {{ loadingMoreHouses ? '加载中...' : `加载更多房屋 (${houses.length}/${housesTotal})` }}
        </view>
      </scroll-view>
    </view>

    <StaffTabbar active-action="finance" />
  </view>
</template>

<style lang="scss" scoped>
@import '../styles/property-theme.scss';

.content {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 24rpx 28rpx 32rpx;
  padding-bottom: calc(156rpx + env(safe-area-inset-bottom));

  &.with-footer {
    padding-bottom: calc(360rpx + env(safe-area-inset-bottom));
  }
}

.above-tabbar {
  bottom: calc(126rpx + env(safe-area-inset-bottom));
  z-index: 95;
}

.more-houses {
  margin-top: 16rpx;
}

.mode-switch {
  display: flex;
  background: #e2e8f0;
  border-radius: 14rpx;
  padding: 6rpx;
  gap: 6rpx;
}

.mode-item {
  flex: 1;
  text-align: center;
  height: 66rpx;
  line-height: 66rpx;
  border-radius: 10rpx;
  font-size: 26rpx;
  color: #475569;
  font-weight: 500;

  &.active {
    background: #ffffff;
    color: #1e40af;
    font-weight: 600;
    box-shadow: 0 2rpx 8rpx rgba(15, 23, 42, 0.08);
  }
}

.field-tag {
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
  font-size: 23rpx;
  color: #1e40af;
  background: #eff6ff;
  padding: 6rpx 14rpx;
  border-radius: 10rpx;
  font-weight: 500;
}

.room-summary {
  .room-owner {
    font-size: 24rpx;
    margin-top: 14rpx;
    color: #334155;
  }
}

.room-name {
  display: flex;
  align-items: baseline;
  gap: 14rpx;

  .room-no {
    font-size: 46rpx;
    line-height: 54rpx;
    font-weight: 700;
    color: #0f172a;
  }

  .room-unit {
    font-size: 24rpx;
    color: #64748b;
  }
}

.finance-total {
  background: linear-gradient(135deg, #fef3c7 0%, #fffbeb 100%);
  border: 2rpx solid #fde68a;
  border-radius: 20rpx;
  padding: 20rpx 24rpx;

  .total-label {
    font-size: 24rpx;
    color: #78350f;
    font-weight: 500;
  }

  .total-amount {
    font-size: 46rpx;
    color: #b45309;
    line-height: 54rpx;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
}

.overdue-line {
  font-size: 23rpx;
  color: #b91c1c;
  margin-top: 8rpx;
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.bills {
  background: #ffffff;
  border: 2rpx solid #e2e8f0;
  border-radius: 20rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 16rpx rgba(15, 23, 42, 0.04);
}

.bill {
  display: flex;
  gap: 18rpx;
  padding: 20rpx 24rpx;
  border-bottom: 2rpx solid #f1f5f9;

  &:last-child {
    border-bottom: 0;
  }
}

.checkbox {
  width: 34rpx;
  height: 34rpx;
  flex: none;
  margin-top: 4rpx;
  border: 2rpx solid #94a3b8;
  border-radius: 8rpx;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 22rpx;
  box-sizing: border-box;

  &.checked {
    background: #1e40af;
    border-color: #1e40af;
  }
}

.bill-main {
  flex: 1;
  min-width: 0;
}

.bill-name,
.bill-amount {
  font-size: 27rpx;
  font-weight: 600;
  line-height: 38rpx;
  color: #0f172a;
}

.bill-amount {
  font-variant-numeric: tabular-nums;
}

.bill-period {
  font-size: 22rpx;
  color: #64748b;
  margin: 6rpx 0;
}

.bill-status {
  font-size: 22rpx;
}

.payment-method {
  display: flex;
  flex-direction: column;
  gap: 14rpx;

  .pm-label {
    font-size: 26rpx;
    font-weight: 600;
    color: #0f172a;
  }
}

.segments {
  display: flex;
  gap: 10rpx;
}

.segment {
  flex: 1;
  height: 68rpx;
  border: 2rpx solid #cbd5e1;
  border-radius: 12rpx;
  background: #ffffff;
  font-size: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #334155;
  box-sizing: border-box;

  &.selected {
    background: #eff6ff;
    color: #1e40af;
    border-color: #1e40af;
    font-weight: 600;
  }
}

.checkout-top {
  margin-bottom: 14rpx;
}

.receivable {
  font-size: 25rpx;
  color: #334155;
  .discount {
    font-size: 23rpx;
    color: #64748b;
  }
}

.receivable-amount {
  font-size: 44rpx;
  color: #1e40af;
  line-height: 52rpx;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.receipt-list {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.rc-main {
  margin-top: 12rpx;
}

.rc-house {
  font-size: 28rpx;
  font-weight: 600;
  color: #0f172a;
}

.rc-sub {
  font-size: 23rpx;
  color: #64748b;
  margin-top: 4rpx;
}

.rc-amount {
  font-size: 34rpx;
  font-weight: 700;
  color: #1e40af;
  font-variant-numeric: tabular-nums;
}

.rc-footer {
  display: flex;
  justify-content: space-between;
  margin-top: 14rpx;
  padding-top: 12rpx;
  border-top: 2rpx solid #f1f5f9;
  font-size: 22rpx;
  color: #64748b;
}

.sheet-head {
  padding-bottom: 18rpx;
  border-bottom: 2rpx solid #e2e8f0;
}

.sheet-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #0f172a;
}

.house-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 12rpx;
  border-bottom: 2rpx solid #f1f5f9;

  &.active {
    background: #eff6ff;
    border-radius: 12rpx;
  }
}

.house-title {
  font-size: 27rpx;
  font-weight: 600;
  color: #0f172a;
}

.house-sub {
  font-size: 22rpx;
  color: #64748b;
  margin-top: 4rpx;
}

.house-ar {
  font-size: 28rpx;
  font-weight: 600;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
}
</style>
