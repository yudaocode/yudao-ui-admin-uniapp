<script lang="ts" setup>
import type { GroupMember } from '../../../../types'

import { computed, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { addGroupAdmin, removeGroupAdmin } from '@/api/im/group'
import { GROUP_ADMIN_MAX_COUNT } from '@/pages-im/utils'
import { CommonStatusEnum, ImGroupMemberRole } from '@/utils/constants'

import GroupMemberPicker from '../../components/group-member-picker.vue'

const props = defineProps<{
  groupId: number // 当前群编号
  members: GroupMember[] // 当前有效群成员
}>()

const emit = defineEmits<{
  success: [] // 管理员更新成功
}>()

const toast = useToast()
const pickerRef = ref<InstanceType<typeof GroupMemberPicker>>()
const selectedIds = ref<number[]>([]) // 当前选中管理员编号
const previousIds = ref<number[]>([]) // 打开时的管理员编号
const submitting = ref(false)
const ownerUserIds = computed(() => props.members
  .filter(item => item.role === ImGroupMemberRole.OWNER)
  .map(item => item.userId))

/** 打开管理员设置 */
function open() {
  previousIds.value = props.members
    .filter(item => item.role === ImGroupMemberRole.ADMIN && item.status !== CommonStatusEnum.DISABLE)
    .map(item => item.userId)
  selectedIds.value = [...previousIds.value]
  submitting.value = false
  pickerRef.value?.open(previousIds.value)
}

/** 确认管理员设置 */
async function confirm(nextIds: number[]) {
  if (!props.groupId) {
    return
  }
  const previousIdSet = new Set(previousIds.value)
  const nextIdSet = new Set(nextIds)
  const addedIds = nextIds.filter(id => !previousIdSet.has(id))
  const removedIds = previousIds.value.filter(id => !nextIdSet.has(id))
  if (addedIds.length === 0 && removedIds.length === 0) {
    pickerRef.value?.close()
    return
  }
  submitting.value = true
  try {
    if (addedIds.length > 0) {
      await addGroupAdmin({ id: props.groupId, userIds: addedIds })
    }
    if (removedIds.length > 0) {
      await removeGroupAdmin({ id: props.groupId, userIds: removedIds })
    }
    toast.success(`已更新群管理员（新增 ${addedIds.length} 位，撤销 ${removedIds.length} 位）`)
    pickerRef.value?.close()
    emit('success')
  } finally {
    submitting.value = false
  }
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <GroupMemberPicker
    ref="pickerRef"
    v-model="selectedIds"
    title="设置群管理员"
    :members="members"
    :hide-ids="ownerUserIds"
    :max-size="GROUP_ADMIN_MAX_COUNT"
    allow-empty
    :loading="submitting"
    :close-on-confirm="false"
    @confirm="confirm"
  />
</template>
