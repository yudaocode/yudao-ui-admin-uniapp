import { ref } from 'vue'

export type StaffRole = 'manager' | 'concierge' | 'finance' | 'engineer' | 'security' | 'cleaning'

export const STAFF_ROLES: StaffRole[] = ['manager', 'concierge', 'finance', 'engineer', 'security', 'cleaning']

const STORAGE_KEY = 'property:staff:role'

function readStoredRole(): StaffRole {
  try {
    const val = uni.getStorageSync(STORAGE_KEY) as string
    return (STAFF_ROLES as string[]).includes(val) ? (val as StaffRole) : 'manager'
  } catch {
    return 'manager'
  }
}

export const currentRole = ref<StaffRole>(readStoredRole())

export function setCurrentRole(role: StaffRole) {
  currentRole.value = role
  try {
    uni.setStorageSync(STORAGE_KEY, role)
  } catch { /* 忽略存储失败 */ }
}
