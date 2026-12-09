<!-- 角色详情页 -->
<script lang="ts" setup>
import type { RoleRespVO } from '@/api/system/role'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { deleteRole, getRole } from '@/api/system/role'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, SystemRoleTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import DataPermissionForm from '../modules/data-permission-form.vue'
import MenuPermissionForm from '../modules/menu-permission-form.vue'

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
const detailData = ref<RoleRespVO>() // 详情数据
const deleting = ref(false) // 删除中
const moreActionVisible = ref(false) // 更多操作菜单
const menuPermissionVisible = ref(false) // 菜单权限弹窗
const dataPermissionVisible = ref(false) // 数据权限弹窗
const moreActions = computed(() => { // 更多操作菜单项，按权限显示
  const actions: Array<{ name: string, value: string }> = []
  if (hasAccessByCodes(['system:permission:assign-role-menu'])) {
    actions.push({ name: '菜单权限', value: 'assignMenu' })
  }
  if (hasAccessByCodes(['system:permission:assign-role-data-scope'])) {
    actions.push({ name: '数据权限', value: 'assignDataScope' })
  }
  return actions
})
const hasMoreActions = computed(() => !!detailData.value?.id && moreActions.value.length > 0) // 是否显示「更多」按钮

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/role/index')
}

/** 加载角色详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getRole(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑角色 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) return
  uni.navigateTo({
    url: `/pages-system/role/form/index?id=${id}`,
  })
}

/** 删除角色 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该角色吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteRole(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('system:role:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 选择更多操作 */
function handleMoreAction({ item }: { item: { value: string } }) {
  if (item.value === 'assignMenu') {
    menuPermissionVisible.value = true
  } else if (item.value === 'assignDataScope') {
    dataPermissionVisible.value = true
  }
}

/** 初始化 */
onMounted(async () => {
  uni.$on('system:role:reload', getDetail)
  await getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('system:role:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="角色详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="角色名称" :value="detailData?.name" />
        <wd-cell title="角色标识" :value="detailData?.code" />
        <wd-cell title="显示顺序" :value="detailData?.sort" />
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="detailData?.type === SystemRoleTypeEnum.CUSTOM && hasAccessByCodes(['system:role:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="detailData?.type === SystemRoleTypeEnum.CUSTOM && hasAccessByCodes(['system:role:delete'])"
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
    <!-- 菜单权限弹窗 -->
    <MenuPermissionForm v-model="menuPermissionVisible" :role="detailData" @success="getDetail" />
    <!-- 数据权限弹窗 -->
    <DataPermissionForm v-model="dataPermissionVisible" :role="detailData" @success="getDetail" />
  </view>
</template>
