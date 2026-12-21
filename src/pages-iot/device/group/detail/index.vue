<!-- 设备分组详情页 -->
<script lang="ts" setup>
import type { IotDeviceGroupRespVO } from '@/api/iot/device/group'

import { onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteDeviceGroup, getDeviceGroup } from '@/api/iot/device/group'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<IotDeviceGroupRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-iot/device/group/index')
}

/** 加载设备分组详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  detailData.value = await getDeviceGroup(props.id)
}

/** 编辑设备分组 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-iot/device/group/form/index?id=${id}` })
}

/** 删除设备分组 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该设备分组吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteDeviceGroup(id)
    toast.success('删除成功')
    uni.$emit('iot:device-group:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar title="设备分组详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="分组编号" :value="detailData?.id" />
        <wd-cell title="分组名字" :value="detailData?.name" />
        <wd-cell title="分组状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="设备数量" :value="String(detailData?.deviceCount || 0)" />
        <wd-cell title="分组描述" :value="detailData?.description" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['iot:device-group:update'])"
          class="flex-1"
          type="warning"
          @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['iot:device-group:delete'])"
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
