<!-- 缺陷类型详情页 -->
<script lang="ts" setup>
import type { MesQcDefectRespVO } from '@/api/mes/qc/defect'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'

import { deleteDefect, getDefect } from '@/api/mes/qc/defect'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<MesQcDefectRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/qc/defect/index')
}

/** 加载缺陷类型详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getDefect(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑缺陷类型 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({ url: `/pages-mes/qc/defect/form/index?id=${props.id}` })
}

/** 删除缺陷类型 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该缺陷类型吗？删除后将无法恢复。',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteDefect(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:qc:defect:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar title="缺陷类型详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="缺陷编码" :value="detailData?.code || '-'" />
        <wd-cell title="缺陷描述" :value="detailData?.name || '-'" />
        <wd-cell title="检测项类型">
          <dict-tag v-if="detailData?.type != null" :type="DICT_TYPE.MES_INDICATOR_TYPE" :value="detailData.type" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="缺陷等级">
          <dict-tag v-if="detailData?.level != null" :type="DICT_TYPE.MES_DEFECT_LEVEL" :value="detailData.level" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
        <wd-cell title="编号" :value="detailData?.id ? String(detailData.id) : '-'" />
      </wd-cell-group>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['mes:qc-defect:update'])"
          class="flex-1"
          type="warning"
          @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['mes:qc-defect:delete'])"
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
