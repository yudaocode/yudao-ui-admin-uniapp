<!-- 排班计划详情页 -->
<script lang="ts" setup>
import type { MesCalPlanRespVO } from '@/api/mes/cal/plan'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref, watch } from 'vue'

import { deletePlan, getPlan } from '@/api/mes/cal/plan'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesCalPlanStatusEnum } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils/id'

import PlanShiftList from '../components/plan-shift-list.vue'
import PlanTeamList from '../components/plan-team-list.vue'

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
const detailData = ref<MesCalPlanRespVO>()
const deleting = ref(false)
const tabType = ref('basic')
const isPrepare = computed(() => detailData.value?.status === MesCalPlanStatusEnum.PREPARE)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/cal/plan/index')
}

/** 加载排班计划详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getPlan(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑排班计划 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({ url: `/pages-mes/cal/plan/form/index?id=${props.id}` })
}

/** 删除排班计划 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({
      title: '删除确认',
      msg: `确定要删除「${detailData.value?.name || detailData.value?.code || props.id}」排班计划吗？删除后会级联清理班次和计划班组关联。`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deletePlan(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:cal:plan:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(() => {
  getDetail()
})

/** 监听计划编号变化 */
watch(() => props.id, () => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="排班计划详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- Tab 切换 -->
    <view class="bg-white">
      <wd-tabs v-model="tabType" shrink>
        <wd-tab title="基本信息" name="basic" />
        <wd-tab title="班次" name="shifts" />
        <wd-tab title="班组" name="teams" />
      </wd-tabs>
    </view>

    <!-- 基本信息 -->
    <scroll-view v-if="tabType === 'basic'" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="计划编码" :value="detailData?.code || '-'" />
        <wd-cell title="计划名称" :value="detailData?.name || '-'" />
        <wd-cell title="班组类型">
          <dict-tag v-if="detailData?.calendarType != null" :type="DICT_TYPE.MES_CAL_CALENDAR_TYPE" :value="detailData.calendarType" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="开始日期" :value="formatDate(detailData?.startDate) || '-'" />
        <wd-cell title="结束日期" :value="formatDate(detailData?.endDate) || '-'" />
        <wd-cell title="轮班方式">
          <dict-tag v-if="detailData?.shiftType != null" :type="DICT_TYPE.MES_CAL_SHIFT_TYPE" :value="detailData.shiftType" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="倒班方式">
          <dict-tag v-if="detailData?.shiftMethod != null" :type="DICT_TYPE.MES_CAL_SHIFT_METHOD" :value="detailData.shiftMethod" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="倒班天数" :value="detailData?.shiftCount ? `${detailData.shiftCount} 天` : '-'" />
        <wd-cell title="单据状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_CAL_PLAN_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
      </wd-cell-group>

      <view class="h-180rpx" />
    </scroll-view>

    <!-- 班次 -->
    <scroll-view v-if="tabType === 'shifts' && props.id" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <PlanShiftList :plan-id="parseId(props.id) as number" :editable="false" :show-title="false" />
      <view class="h-48rpx" />
    </scroll-view>

    <!-- 班组 -->
    <scroll-view v-if="tabType === 'teams' && props.id" class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <PlanTeamList :plan-id="parseId(props.id) as number" :editable="false" :show-title="false" />
      <view class="h-48rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view
      v-if="tabType === 'basic' && isPrepare && (hasAccessByCodes(['mes:cal-plan:update']) || hasAccessByCodes(['mes:cal-plan:delete']))"
      class="yd-detail-footer"
    >
      <view class="yd-detail-footer-actions">
        <wd-button v-if="isPrepare && hasAccessByCodes(['mes:cal-plan:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="isPrepare && hasAccessByCodes(['mes:cal-plan:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
