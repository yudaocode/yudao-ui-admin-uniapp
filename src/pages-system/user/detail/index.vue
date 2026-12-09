<!-- 用户详情页 -->
<script lang="ts" setup>
import type { UserRespVO } from '@/api/system/user'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { deleteUser, getUser, updateUserStatus } from '@/api/system/user'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import PasswordForm from '../modules/password-form.vue'
import RoleAssignForm from '../modules/role-assign-form.vue'

const props = defineProps<{
  id?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<UserRespVO>() // 详情数据
const deleting = ref(false) // 删除中
const moreActionVisible = ref(false) // 更多操作菜单显示状态
const passwordFormVisible = ref(false) // 重置密码弹窗显示状态
const roleAssignFormVisible = ref(false) // 分配角色弹窗显示状态
const moreActions = computed(() => { // 更多操作菜单项，按权限显示
  const actions = []
  if (hasAccessByCodes(['system:user:update'])) {
    actions.push({
      name: detailData.value?.status === CommonStatusEnum.ENABLE ? '禁用用户' : '开启用户',
      value: 'update-status',
    })
  }
  if (hasAccessByCodes(['system:user:update-password'])) {
    actions.push({ name: '重置密码', value: 'resetPassword' })
  }
  if (hasAccessByCodes(['system:permission:assign-user-role'])) {
    actions.push({ name: '分配角色', value: 'assignRole' })
  }
  return actions
})
const hasMoreActions = computed(() => moreActions.value.length > 0) // 是否显示「更多」按钮

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/user/index')
}

/** 加载用户详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getUser(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑用户 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) return
  uni.navigateTo({
    url: `/pages-system/user/form/index?id=${id}`,
  })
}

/** 删除用户 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该用户吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteUser(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('system:user:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 处理更多操作 */
function handleMoreAction({ item }: { item: { value: string } }) {
  if (item.value === 'resetPassword') {
    passwordFormVisible.value = true
  } else if (item.value === 'assignRole') {
    roleAssignFormVisible.value = true
  } else if (item.value === 'update-status') {
    handleUpdateStatus()
  }
}

/** 更新用户状态 */
async function handleUpdateStatus() {
  const id = parseId(props.id)
  if (!id || !detailData.value) return
  const willEnable = detailData.value.status === CommonStatusEnum.DISABLE
  try {
    await dialog.confirm({
      title: '提示',
      msg: willEnable ? '确定要开启该用户吗？' : '确定要禁用该用户吗？',
    })
  } catch {
    return
  }
  // 提交请求
  await updateUserStatus(id, willEnable ? CommonStatusEnum.ENABLE : CommonStatusEnum.DISABLE)
  toast.success(willEnable ? '开启成功' : '禁用成功')
  // 通知列表和详情刷新
  uni.$emit('system:user:reload')
}

/** 初始化 */
onMounted(async () => {
  uni.$on('system:user:reload', getDetail)
  await getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('system:user:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="用户详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="头像">
          <wd-img v-if="detailData?.avatar" :src="detailData.avatar" width="80rpx" height="80rpx" mode="aspectFill" round enable-preview />
        </wd-cell>
        <wd-cell title="用户昵称" :value="detailData?.nickname" />
        <wd-cell title="用户账号" :value="detailData?.username" />
        <wd-cell title="手机号码" :value="detailData?.mobile" />
        <wd-cell title="邮箱" :value="detailData?.email" />
        <wd-cell title="部门" :value="detailData?.deptName" />
        <wd-cell title="性别">
          <dict-tag :type="DICT_TYPE.SYSTEM_USER_SEX" :value="detailData?.sex" />
        </wd-cell>
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="最后登录 IP" :value="detailData?.loginIp" />
        <wd-cell title="最后登录时间" :value="formatDateTime(detailData?.loginDate)" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['system:user:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['system:user:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
        <wd-button
          v-if="hasMoreActions"
          class="flex-1" type="info" @click="moreActionVisible = true"
        >
          更多
        </wd-button>
      </view>
    </view>

    <!-- 更多操作菜单 -->
    <wd-action-sheet v-model="moreActionVisible" :actions="moreActions" @select="handleMoreAction" />
    <!-- 重置密码弹窗 -->
    <PasswordForm v-model="passwordFormVisible" :user-id="detailData?.id" @success="getDetail" />
    <!-- 分配角色弹窗 -->
    <RoleAssignForm v-model="roleAssignFormVisible" :user-id="detailData?.id" @success="getDetail" />
  </view>
</template>
