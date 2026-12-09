<script lang="ts" setup>
import type { RoleRespVO } from '@/api/system/role'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref, watch } from 'vue'

import { assignUserRole, getUserRoleIds } from '@/api/system/permission'
import { getSimpleRoleList } from '@/api/system/role'

const props = defineProps<{
  modelValue: boolean
  userId?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'success': []
}>()

const toast = useToast()
const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
}) // 弹窗显示状态
const loading = ref(false) // 表单提交中
const roleList = ref<RoleRespVO[]>([]) // 角色精简列表
const selectedIds = ref<number[]>([]) // 选中的角色编号

/** 关闭弹窗 */
function handleClose() {
  visible.value = false
}

/** 分配用户角色 */
async function handleConfirm() {
  if (!props.userId) return
  loading.value = true
  try {
    // 提交请求
    await assignUserRole(props.userId, selectedIds.value)
    toast.success('角色分配成功')
    handleClose()
    emit('success')
  } finally {
    loading.value = false
  }
}

/** 弹窗打开时加载角色列表和用户已有角色 */
watch(
  () => props.modelValue,
  async (val) => {
    if (!val || !props.userId) return
    if (roleList.value.length === 0) {
      roleList.value = await getSimpleRoleList()
    }
    selectedIds.value = await getUserRoleIds(props.userId)
  },
)
</script>

<template>
  <wd-popup v-model="visible" position="bottom" custom-style="border-radius: 24rpx 24rpx 0 0;" @close="handleClose">
    <view class="p-32rpx">
      <view class="mb-24rpx flex items-center justify-between">
        <text class="text-32rpx text-[#333] font-semibold">分配角色</text>
        <wd-icon name="close" size="20px" @click="handleClose" />
      </view>
      <wd-checkbox-group v-model="selectedIds" type="button">
        <wd-checkbox v-for="item in roleList" :key="item.id" :name="item.id">
          {{ item.name }}
        </wd-checkbox>
      </wd-checkbox-group>
      <view class="mt-32rpx">
        <wd-button type="primary" block :loading="loading" @click="handleConfirm">
          确定
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>
