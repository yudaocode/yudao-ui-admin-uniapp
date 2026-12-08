import { ref } from 'vue'

export type StaffRole = 'manager' | 'concierge' | 'finance' | 'engineer' | 'security' | 'cleaning'

export const STAFF_ROLES: StaffRole[] = ['manager', 'concierge', 'finance', 'engineer', 'security', 'cleaning']

const STORAGE_PREFIX = 'property:staff:role:'

function roleStorageKey(employeeId: string): string {
  return `${STORAGE_PREFIX}${employeeId}`
}

function readStoredRoleForEmployee(employeeId: string): StaffRole | null {
  if (!employeeId)
    return null
  try {
    const val = uni.getStorageSync(roleStorageKey(employeeId)) as string
    return (STAFF_ROLES as string[]).includes(val) ? (val as StaffRole) : null
  } catch {
    return null
  }
}

export function inferRoleFromBackend(roles?: string[]): StaffRole {
  const joined = (roles ?? []).map(r => r.toLowerCase()).join(' ')
  if (!joined)
    return 'manager'
  if (/manager|leader|director|super_admin|tenant_admin|\badmin\b/.test(joined))
    return 'manager'
  if (/finance|cashier|accountant|fee/.test(joined))
    return 'finance'
  if (/concierge|butler|steward|customer|service/.test(joined))
    return 'concierge'
  if (/security|guard|patrol|order/.test(joined))
    return 'security'
  if (/clean|green|sanitation|landscape/.test(joined))
    return 'cleaning'
  if (/engineer|repair|maintain|tech/.test(joined))
    return 'engineer'
  return 'manager'
}

export const currentRole = ref<StaffRole>('manager')
export const roleBoundEmployeeId = ref<string>('')

export function setCurrentRole(role: StaffRole, employeeId?: string) {
  currentRole.value = role
  const targetId = employeeId ?? roleBoundEmployeeId.value
  if (!targetId)
    return
  roleBoundEmployeeId.value = targetId
  try {
    uni.setStorageSync(roleStorageKey(targetId), role)
  } catch { /* 忽略存储失败 */ }
}

export function syncRoleForContext(
  employeeId: string,
  backendRoles?: string[],
  explicitRole?: StaffRole,
): StaffRole {
  if (!employeeId) {
    currentRole.value = explicitRole ?? 'manager'
    roleBoundEmployeeId.value = ''
    return currentRole.value
  }
  roleBoundEmployeeId.value = employeeId
  if (explicitRole && (STAFF_ROLES as string[]).includes(explicitRole)) {
    setCurrentRole(explicitRole, employeeId)
    return explicitRole
  }
  const stored = readStoredRoleForEmployee(employeeId)
  if (stored) {
    currentRole.value = stored
    return stored
  }
  const inferred = inferRoleFromBackend(backendRoles)
  currentRole.value = inferred
  return inferred
}

export function resetRoleState() {
  currentRole.value = 'manager'
  roleBoundEmployeeId.value = ''
}
