<!-- 仓库详情页 -->
<script lang="ts" setup>
import type { ErpWarehouseRespVO } from '@/api/erp/stock/warehouse'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteWarehouse, getWarehouse, updateWarehouseDefaultStatus } from '@/api/erp/stock/warehouse'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { formatYuan } from '@/utils/number'

const props = defineProps<{ id?: number }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<ErpWarehouseRespVO>()
const deleting = ref(false)
const defaultLoading = ref(false) // 默认状态修改中

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-erp/stock/warehouse/index')
}

/** 加载仓库详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getWarehouse(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑仓库 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-erp/stock/warehouse/form/index?id=${id}` })
}

/** 删除仓库 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id || deleting.value || defaultLoading.value) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该仓库吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteWarehouse(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('erp:warehouse:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 修改默认状态 */
async function handleUpdateDefaultStatus() {
  if (!props.id || !detailData.value || defaultLoading.value || deleting.value) {
    return
  }
  const nextDefaultStatus = !detailData.value.defaultStatus
  const actionName = nextDefaultStatus ? '设置' : '取消'
  try {
    await dialog.confirm({ title: '提示', msg: `确定要${actionName}“${detailData.value.name || '该仓库'}”默认吗？` })
  } catch {
    return
  }
  defaultLoading.value = true
  try {
    await updateWarehouseDefaultStatus(props.id, nextDefaultStatus)
    toast.success(`${actionName}成功`)
    uni.$emit('erp:warehouse:reload')
    await getDetail()
  } finally {
    defaultLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('erp:warehouse:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('erp:warehouse:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar title="仓库详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="仓库名称" :value="detailData?.name" />
        <wd-cell title="仓库地址" :value="detailData?.address" />
        <wd-cell title="仓库状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="是否默认">
          <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="detailData?.defaultStatus" />
        </wd-cell>
        <wd-cell title="仓储费" :value="formatYuan(detailData?.warehousePrice)" />
        <wd-cell title="搬运费" :value="formatYuan(detailData?.truckagePrice)" />
        <wd-cell title="负责人" :value="detailData?.principal" />
        <wd-cell title="排序" :value="detailData?.sort" />
        <wd-cell title="备注" :value="detailData?.remark" />
      </wd-cell-group>

      <!-- 底部留白：避免内容被固定操作栏遮挡 -->
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['erp:warehouse:update']) || hasAccessByCodes(['erp:warehouse:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['erp:warehouse:update'])" class="flex-1" type="warning" :disabled="defaultLoading || deleting" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['erp:warehouse:update'])" class="flex-1" type="primary" :loading="defaultLoading" :disabled="deleting" @click="handleUpdateDefaultStatus">
          {{ detailData?.defaultStatus ? '取消默认' : '设为默认' }}
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['erp:warehouse:delete'])" class="flex-1" type="danger" :loading="deleting" :disabled="defaultLoading" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
