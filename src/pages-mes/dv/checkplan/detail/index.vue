<!-- 点检方案详情页 -->
<script lang="ts" setup>
import type { MesDvCheckPlanRespVO } from '@/api/mes/dv/check-plan'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { deleteCheckPlan, disableCheckPlan, enableCheckPlan, getCheckPlan } from '@/api/mes/dv/check-plan'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesDvCheckPlanStatusEnum } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import MachineryList from '../components/machinery-list.vue'
import SubjectList from '../components/subject-list.vue'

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
const detailData = ref<MesDvCheckPlanRespVO>()
const deleting = ref(false)
const tabType = ref('basic')
const canUpdatePrepare = computed(() => (
  hasAccessByCodes(['mes:dv-check-plan:update'])
  && detailData.value?.status === MesDvCheckPlanStatusEnum.PREPARE
))
const canDeletePrepare = computed(() => (
  hasAccessByCodes(['mes:dv-check-plan:delete'])
  && detailData.value?.status === MesDvCheckPlanStatusEnum.PREPARE
))
const canEnable = computed(() => (
  hasAccessByCodes(['mes:dv-check-plan:update'])
  && detailData.value?.status === MesDvCheckPlanStatusEnum.PREPARE
))
const canDisable = computed(() => (
  hasAccessByCodes(['mes:dv-check-plan:update'])
  && detailData.value?.status === MesDvCheckPlanStatusEnum.ENABLED
))
const hasFooter = computed(() => (
  canUpdatePrepare.value || canDeletePrepare.value || canEnable.value || canDisable.value
))

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/dv/checkplan/index')
}

/** 加载点检方案详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getCheckPlan(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑点检方案 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({
    url: `/pages-mes/dv/checkplan/form/index?id=${props.id}`,
  })
}

/** 删除点检方案 */
async function handleDelete() {
  if (!props.id || !detailData.value) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除「${detailData.value.name || detailData.value.code}」吗？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteCheckPlan(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:dv:checkplan:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 启用 */
async function handleEnable() {
  if (!props.id) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认启用该点检保养方案？启用后将不可修改或删除。',
    })
  } catch {
    return
  }
  await enableCheckPlan(props.id as number)
  toast.success('启用成功')
  uni.$emit('mes:dv:checkplan:reload')
  await getDetail()
}

/** 停用 */
async function handleDisable() {
  if (!props.id) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认停用该点检保养方案？',
    })
  } catch {
    return
  }
  await disableCheckPlan(props.id as number)
  toast.success('停用成功')
  uni.$emit('mes:dv:checkplan:reload')
  await getDetail()
}

/** 初始化 */
onShow(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="MES 点检方案详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- Tab 切换 -->
    <view class="bg-white">
      <wd-tabs v-model="tabType" shrink>
        <wd-tab title="基本信息" name="basic" />
        <wd-tab title="设备清单" name="machinery" />
        <wd-tab title="项目清单" name="subjects" />
      </wd-tabs>
    </view>

    <!-- 基本信息 -->
    <scroll-view v-if="tabType === 'basic'" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="方案编码" :value="detailData?.code || '-'" />
        <wd-cell title="方案名称" :value="detailData?.name || '-'" />
        <wd-cell title="方案类型">
          <dict-tag v-if="detailData?.type != null" :type="DICT_TYPE.MES_DV_SUBJECT_TYPE" :value="detailData.type" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="周期数量" :value="detailData?.cycleCount != null ? String(detailData.cycleCount) : '-'" />
        <wd-cell title="周期类型">
          <dict-tag v-if="detailData?.cycleType != null" :type="DICT_TYPE.MES_DV_CYCLE_TYPE" :value="detailData.cycleType" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="开始日期" :value="formatDate(detailData?.startDate) || '-'" />
        <wd-cell title="结束日期" :value="formatDate(detailData?.endDate) || '-'" />
        <wd-cell title="状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_DV_CHECK_PLAN_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
      </wd-cell-group>
      <view class="h-180rpx" />
    </scroll-view>

    <!-- 设备清单 -->
    <scroll-view v-if="tabType === 'machinery' && props.id" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <MachineryList :plan-id="parseId(props.id) as number" readonly :show-title="false" />
      <view class="h-48rpx" />
    </scroll-view>

    <!-- 项目清单 -->
    <scroll-view v-if="tabType === 'subjects' && props.id" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <SubjectList :plan-id="parseId(props.id) as number" :type="detailData?.type" readonly :show-title="false" />
      <view class="h-48rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="tabType === 'basic' && hasFooter" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="canUpdatePrepare"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="canDeletePrepare"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
        <wd-button
          v-if="canEnable"
          class="flex-1" type="success" @click="handleEnable"
        >
          启用
        </wd-button>
        <wd-button
          v-if="canDisable"
          class="flex-1" type="warning" @click="handleDisable"
        >
          停用
        </wd-button>
      </view>
    </view>
  </view>
</template>
