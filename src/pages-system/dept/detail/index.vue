<!-- 部门详情页 -->
<script lang="ts" setup>
import type { DeptRespVO, DeptSimpleRespVO } from '@/api/system/dept'
import type { UserSimpleRespVO } from '@/api/system/user'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteDept, getDept, getSimpleDeptList } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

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
const detailData = ref<DeptRespVO>()
const deleting = ref(false)
const deptList = ref<DeptSimpleRespVO[]>([]) // 上级部门名称映射
const userList = ref<UserSimpleRespVO[]>([]) // 负责人名称映射

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/dept/index')
}

/** 获取上级部门名称 */
function getParentName() {
  const parentId = detailData.value?.parentId
  return parentId === 0 ? '顶级部门' : deptList.value.find(dept => dept.id === parentId)?.name
}

/** 获取负责人名称 */
function getLeaderName() {
  return userList.value.find(user => user.id === detailData.value?.leaderUserId)?.nickname
}

/** 加载部门详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getDept(id)
    // 加载上级部门和负责人名称
    deptList.value = await getSimpleDeptList()
    userList.value = await getSimpleUserList()
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑部门 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-system/dept/form/index?id=${id}`,
  })
}

/** 删除部门 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该部门吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteDept(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('system:dept:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  uni.$on('system:dept:reload', getDetail)
  await getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('system:dept:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="部门详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="部门名称" :value="detailData?.name" />
        <wd-cell title="上级部门" :value="getParentName()" />
        <wd-cell title="负责人" :value="getLeaderName()" />
        <wd-cell title="联系电话" :value="detailData?.phone" />
        <wd-cell title="邮箱" :value="detailData?.email" />
        <wd-cell title="显示顺序" :value="detailData?.sort" />
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['system:dept:update'])"
          class="flex-1"
          type="warning"
          @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['system:dept:delete'])"
          class="flex-1"
          type="danger"
          :loading="deleting"
          @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
