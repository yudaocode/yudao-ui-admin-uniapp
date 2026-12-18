<!-- 租户详情页 -->
<script lang="ts" setup>
import type { TenantRespVO } from '@/api/system/tenant'
import type { TenantPackageSimpleRespVO } from '@/api/system/tenant/package'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteTenant, getTenant } from '@/api/system/tenant'
import { getSimpleTenantPackageList } from '@/api/system/tenant/package'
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
const detailData = ref<TenantRespVO>()
const deleting = ref(false)
const packageList = ref<TenantPackageSimpleRespVO[]>([]) // 租户套餐精简列表，用于显示套餐名

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/tenant/index')
}

/** 加载租户套餐精简列表 */
async function loadPackageList() {
  packageList.value = await getSimpleTenantPackageList()
}

/** 获取租户套餐名称 */
function getPackageName(packageId?: number) {
  if (packageId === 0) {
    return '系统租户'
  }
  const pkg = packageList.value.find(item => item.id === packageId)
  return pkg?.name
}

/** 加载租户详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getTenant(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑租户 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-system/tenant/tenant/form/index?id=${id}`,
  })
}

/** 删除租户 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该租户吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteTenant(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('system:tenant:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  uni.$on('system:tenant:reload', getDetail)
  await loadPackageList()
  await getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('system:tenant:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="租户详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="租户编号" :value="detailData?.id" />
        <wd-cell title="租户名称" :value="detailData?.name" />
        <wd-cell title="租户套餐" :value="getPackageName(detailData?.packageId)" />
        <wd-cell title="联系人" :value="detailData?.contactName" />
        <wd-cell title="联系手机" :value="detailData?.contactMobile" />
        <wd-cell title="账号额度" :value="detailData?.accountCount" />
        <wd-cell title="过期时间" :value="formatDateTime(detailData?.expireTime)" />
        <wd-cell title="绑定域名" :value="detailData?.websites?.join(', ')" />
        <wd-cell title="租户状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['system:tenant:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['system:tenant:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
