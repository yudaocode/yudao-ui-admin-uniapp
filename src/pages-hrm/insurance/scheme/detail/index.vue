<!-- 社保方案详情页 -->
<script lang="ts" setup>
import type { HrmInsuranceSchemeProjectRespVO, HrmInsuranceSchemeRespVO } from '@/api/hrm/insurance/scheme'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteInsuranceScheme, getInsuranceScheme } from '@/api/hrm/insurance/scheme'
import { useAccess } from '@/hooks/useAccess'
import {
  calculateHrmInsuranceProjectAmount,
  formatHrmInsuranceProjectName,
  isHrmInsuranceProvidentFundProject,
  isHrmInsuranceSocialProject,
} from '@/pages-hrm/utils'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, HrmInsuranceSchemeType } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { formatDisplayPercent, formatYuan } from '@/utils/number'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<Partial<HrmInsuranceSchemeRespVO>>({
  name: '',
})
const deleting = ref(false) // 删除中
const hasFooter = computed(() => hasAccessByCodes([
  'hrm:insurance:scheme:update',
  'hrm:insurance:scheme:delete',
])) // 底部操作区
const householdTypeLabel = computed(() => detailData.value.householdType) // 可选参保方案展示
const projectSections = computed(() => {
  const projects = detailData.value.projectList || []
  return [
    {
      key: 'social',
      label: '社保',
      projects: projects.filter(item => isHrmInsuranceSocialProject(item.type)),
      corporateTotal: sumProjectAmount(
        projects.filter(item => isHrmInsuranceSocialProject(item.type)),
        'corporate',
      ),
      personalTotal: sumProjectAmount(
        projects.filter(item => isHrmInsuranceSocialProject(item.type)),
        'personal',
      ),
    },
    {
      key: 'providentFund',
      label: '公积金',
      projects: projects.filter(item => isHrmInsuranceProvidentFundProject(item.type)),
      corporateTotal: sumProjectAmount(
        projects.filter(item => isHrmInsuranceProvidentFundProject(item.type)),
        'corporate',
      ),
      personalTotal: sumProjectAmount(
        projects.filter(item => isHrmInsuranceProvidentFundProject(item.type)),
        'personal',
      ),
    },
  ]
}) // 社保 / 公积金分区

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-hrm/insurance/scheme/index')
}

/** 加载详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  detailData.value = await getInsuranceScheme(props.id)
}

/** 获得项目金额 */
function getProjectAmount(project: HrmInsuranceSchemeProjectRespVO, side: 'corporate' | 'personal') {
  if (detailData.value.type === HrmInsuranceSchemeType.PROPORTION) {
    return calculateHrmInsuranceProjectAmount(project, side)
  }
  return side === 'corporate' ? project.corporateAmount : project.personalAmount
}

/** 合计项目金额 */
function sumProjectAmount(
  projects: HrmInsuranceSchemeProjectRespVO[],
  side: 'corporate' | 'personal',
) {
  return projects.reduce((total, project) => total + Number(getProjectAmount(project, side) || 0), 0)
}

/** 编辑 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-hrm/insurance/scheme/form/index?id=${id}`,
  })
}

/** 删除 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认删除社保方案「${detailData.value.name}」吗？`,
    })
  } catch {
    return
  }

  deleting.value = true
  try {
    await deleteInsuranceScheme(id)
    toast.success('删除成功')
    uni.$emit('hrm:insurance:scheme:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('hrm:insurance:scheme:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('hrm:insurance:scheme:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="社保方案详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view class="pb-160rpx">
      <wd-cell-group border title="基本信息">
        <wd-cell title="方案名称" :value="detailData.name" />
        <wd-cell title="参保城市" :value="detailData.areaName" />
        <wd-cell title="可选参保方案" :value="householdTypeLabel" />
        <wd-cell title="方案类型">
          <dict-tag
            :type="DICT_TYPE.HRM_INSURANCE_SCHEME_TYPE"
            :value="detailData.type"
          />
        </wd-cell>
        <wd-cell title="使用人数" :value="String(detailData.useCount ?? 0)" />
        <wd-cell title="历史月记录" :value="String(detailData.monthRecordCount ?? 0)" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime)" />
      </wd-cell-group>

      <!-- 缴费项目 -->
      <view
        v-for="section in projectSections"
        :key="section.key"
        class="mx-24rpx mt-24rpx"
      >
        <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
          {{ section.label }}
        </view>
        <view
          v-for="(item, index) in section.projects"
          :key="item.id || `${section.key}-${index}`"
          class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="mb-12rpx text-30rpx text-[#333] font-semibold">
            {{ formatHrmInsuranceProjectName(item) }}
          </view>
          <view class="mb-8rpx text-26rpx text-[#666]">
            默认基数：{{ formatYuan(item.baseAmount) }}
          </view>
          <view
            v-if="detailData.type === HrmInsuranceSchemeType.PROPORTION"
            class="mb-8rpx text-26rpx text-[#666]"
          >
            公司比例：{{ formatDisplayPercent(item.corporateRate) }}
            <text class="mx-8rpx text-[#ddd]">|</text>
            个人比例：{{ formatDisplayPercent(item.personalRate) }}
          </view>
          <view class="mb-8rpx text-26rpx text-[#666]">
            公司金额：{{ formatYuan(getProjectAmount(item, 'corporate')) }}
          </view>
          <view class="text-26rpx text-[#666]">
            个人金额：{{ formatYuan(getProjectAmount(item, 'personal')) }}
          </view>
        </view>
        <view
          v-if="!section.projects.length"
          class="rounded-12rpx bg-white p-48rpx text-center text-28rpx text-[#999]"
        >
          暂无{{ section.label }}项目
        </view>
        <view v-else class="rounded-12rpx bg-white p-24rpx shadow-sm">
          <view class="text-28rpx text-[#333] font-semibold">
            {{ section.label }}合计
          </view>
          <view class="mt-12rpx text-26rpx text-[#666]">
            公司：{{ formatYuan(section.corporateTotal) }}
            <text class="mx-8rpx text-[#ddd]">|</text>
            个人：{{ formatYuan(section.personalTotal) }}
          </view>
        </view>
      </view>
    </view>

    <!-- 底部操作按钮 -->
    <view v-if="hasFooter" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['hrm:insurance:scheme:update'])"
          class="flex-1"
          type="warning"
          @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['hrm:insurance:scheme:delete'])"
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
