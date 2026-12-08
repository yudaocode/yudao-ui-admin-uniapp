import { http } from '@/http/http'
import { projectHeader } from './common'

export interface HouseAr {
  houseId: string
  houseCode: string
  buildingId?: string | null
  buildingName?: string | null
  unitId?: string | null
  unitName?: string | null
  floorId?: string | null
  floorName?: string | null
  floorNo?: number | null
  payerName?: string | null
  outstanding: string
  billCount: number
  unpushedCount: number
  overdue: boolean
}

export interface HouseArPage {
  list: HouseAr[]
  total: number
  allCount: number
  overdueCount: number
  settledCount: number
  overdueTotal: string
  pageNo: number
  pageSize: number
}

export interface BillItem {
  id: string
  billNo: string
  period: string
  houseId?: string | null
  houseCode?: string | null
  payerResidentId?: string | null
  payerName?: string | null
  servicePeriodStart?: string | null
  servicePeriodEnd?: string | null
  dueDate?: string | null
  receivableAmount: string
  actualAmount: string
  receivedAmount: string
  outstandingAmount: string
  status: 'PAID' | 'PARTIAL' | 'UNPAID' | 'VOIDED' | string
  version: number
  pushedAt?: string | null
  chargeItemNames?: string | null
  parkingCode?: string | null
}

export interface BillPage {
  list: BillItem[]
  total: number
  pageNo: number
  pageSize: number
}

export interface ReceiptItem {
  id: string
  receiptNo: string
  houseId?: string | null
  houseCode?: string | null
  houseName?: string | null
  payerName?: string | null
  amount: string
  receivedAt?: string | null
  status: string
  chargeItemNames?: string | null
  paymentMethods?: string | null
  receiverName?: string | null
}

export interface ReceiptPage {
  list: ReceiptItem[]
  total: number
  pageNo: number
  pageSize: number
}

export interface QuickCollectInput {
  bills: Array<{ billId: string, amount: string }>
  payments: Array<{
    settlementMode: 'CHANNEL' | 'OFFLINE'
    paymentMethod: 'ALIPAY' | 'BANK_TRANSFER' | 'CASH' | 'OTHER' | 'WECHAT'
    amount: string
    receivedBy?: string
    paidAt?: string
  }>
  receivedAt?: string
  payerResidentId?: string
  payerName?: string
  note?: string
}

export interface QuickCollectResult {
  receipt: ReceiptItem
}

export function getHouseArPage(
  projectId: string,
  params: {
    houseCode?: string
    ownerName?: string
    houseId?: string
    status?: 'ALL' | 'OVERDUE' | 'SETTLED'
    pageNo: number
    pageSize: number
  },
) {
  return http.get<HouseArPage>(
    '/property/v1/ar/houses/page',
    params,
    projectHeader(projectId),
    { hideErrorToast: true },
  )
}

export function getBills(
  projectId: string,
  params: {
    houseId?: string
    houseCode?: string
    payerName?: string
    pushed?: 'NO' | 'YES'
    status?: 'PAID' | 'PARTIAL' | 'UNPAID' | 'VOIDED'
    pageNo: number
    pageSize: number
  },
) {
  return http.get<BillPage>(
    '/property/v1/bills',
    params,
    projectHeader(projectId),
    { hideErrorToast: true },
  )
}

export function getReceipts(
  projectId: string,
  params: {
    pageNo: number
    pageSize: number
  },
) {
  return http.get<ReceiptPage>(
    '/property/v1/receipts',
    params,
    projectHeader(projectId),
    { hideErrorToast: true },
  )
}

export function quickCollect(
  projectId: string,
  data: QuickCollectInput,
  key: string,
) {
  return http.post<QuickCollectResult>(
    '/property/v1/receipts/quick-collect',
    data,
    undefined,
    projectHeader(projectId, key),
  )
}
