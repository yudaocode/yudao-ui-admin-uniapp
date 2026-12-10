<!-- 安灯呼叫记录详情页 -->
<script lang="ts" setup>
import type { MesProAndonRecordRespVO } from '@/api/mes/pro/andon/record'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { deleteAndonRecord, getAndonRecord } from '@/api/mes/pro/andon/record'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesProAndonStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{
  id?: number | string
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
const detailData = ref<MesProAndonRecordRespVO>()
const deleting = ref(false)
const hasActiveActions = computed(() => {
  return detailData.value?.status === MesProAndonStatusEnum.ACTIVE
    && (hasAccessByCodes(['mes:pro-andon-record:update']) || hasAccessByCodes(['mes:pro-andon-record:delete']))
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/pro/andon/record/index')
}

/** 加载安灯呼叫记录详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getAndonRecord(props.id as number)
  } finally {
    toast.close()
  }
}

/** 处置安灯呼叫记录 */
function handleDispose() {
  if (!props.id) return
  uni.navigateTo({ url: `/pages-mes/pro/andon/record/form/index?id=${props.id}&mode=update` })
}

/** 删除安灯呼叫记录 */
async function handleDelete() {
  if (!props.id || !detailData.value) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除「${detailData.value.reason || detailData.value.id}」安灯呼叫记录吗？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteAndonRecord(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:pro:andon:record:reload')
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
    <wd-navbar
      title="MES 安灯呼叫记录详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <view class="my-24rpx px-24rpx text-28rpx text-[#333] font-semibold">
        呼叫信息
      </view>
      <wd-cell-group border>
        <wd-cell title="编号" :value="detailData?.id ? String(detailData.id) : '-'" />
        <wd-cell title="工作站编码" :value="detailData?.workstationCode || '-'" />
        <wd-cell title="工作站名称" :value="detailData?.workstationName || '-'" />
        <wd-cell title="生产工单" :value="detailData?.workOrderCode || '-'" />
        <wd-cell title="工序名称" :value="detailData?.processName || '-'" />
        <wd-cell title="发起人" :value="detailData?.userNickname || '-'" />
        <wd-cell title="发起时间" :value="formatDateTime(detailData?.createTime) || '-'" />
        <wd-cell title="呼叫原因" :value="detailData?.reason || '-'" />
        <wd-cell title="级别">
          <dict-tag v-if="detailData?.level != null" :type="DICT_TYPE.MES_PRO_ANDON_LEVEL" :value="detailData.level" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="处置状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_PRO_ANDON_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
      </wd-cell-group>

      <view class="my-24rpx px-24rpx text-28rpx text-[#333] font-semibold">
        处置信息
      </view>
      <wd-cell-group border>
        <wd-cell title="处置时间" :value="formatDateTime(detailData?.handleTime) || '-'" />
        <wd-cell title="处置人" :value="detailData?.handlerUserNickname || '-'" />
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
      </wd-cell-group>
      <view class="h-180rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="hasActiveActions" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['mes:pro-andon-record:update'])"
          class="flex-1"
          type="success"
          @click="handleDispose"
        >
          处置
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['mes:pro-andon-record:delete'])"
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
