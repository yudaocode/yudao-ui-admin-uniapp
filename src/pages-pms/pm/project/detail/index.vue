<!-- 项目详情页 -->
<script lang="ts" setup>
import type { PmsProjectRespVO } from '@/api/pms/pm/project'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getProject } from '@/api/pms/pm/project'
import { createProjectFavorite, deleteProjectFavorite } from '@/api/pms/pm/project/favorite'
import { exitProject } from '@/api/pms/pm/project/member'
import IterationSection from '@/pages-pms/pm/iteration/components/iteration-section.vue'
import { PmsProjectStatus, PmsProjectType, PmsWorkItemType } from '@/utils/constants'
import WorkItemSection from '@/pages-pms/pm/workitem/components/work-item-section.vue'
import { navigateBackPlus } from '@/utils'

import GanttSection from './modules/gantt-section.vue'
import OverviewSection from './modules/overview-section.vue'
import PlanningSection from './modules/planning-section.vue'
import WorklogSection from './modules/worklog-section.vue'

const props = defineProps<{
  id?: number | any
  tabs?: string // 初始页签
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const dialog = useDialog()
const detailData = ref<PmsProjectRespVO>()
const tabIndex = ref(0)
const moreVisible = ref(false)
const pendingAssigneeUserId = ref<number>() // 概况「分配给我的-查看更多」带过来的负责人预选

const allTabs = [
  { key: 'overview', title: '概况', agile: false },
  { key: 'planning', title: '待规划', agile: true },
  { key: 'iteration', title: '迭代', agile: true },
  { key: 'all', title: '全部事项', agile: true },
  { key: 'requirement', title: '需求', agile: true },
  { key: 'task', title: '任务', agile: false },
  { key: 'defect', title: '缺陷', agile: true },
  { key: 'gantt', title: '甘特图', agile: false },
  { key: 'worklog', title: '工时', agile: true },
]
const agileProject = computed(() => detailData.value?.type === PmsProjectType.AGILE)
const availableTabs = computed(() => allTabs.filter(tab => !tab.agile || agileProject.value)) // 当前项目可用页签
const activeTab = computed(() => availableTabs.value[tabIndex.value]?.key || 'overview')
const editable = computed(() =>
  Boolean(detailData.value?.writeStatus && detailData.value.status === PmsProjectStatus.ACTIVE),
) // 当前用户是否可以编辑项目业务数据
const moreActions = computed(() => {
  if (!detailData.value) {
    return []
  }
  const actions: Array<{ name: string }> = []
  if (detailData.value.adminStatus) {
    actions.push({ name: '项目设置' })
  }
  if (detailData.value.exitStatus) {
    actions.push({ name: '退出项目' })
  }
  return actions
})

/** 概况页请求切换页签 */
function handleOpenTab(tab: string, assigneeUserId?: number) {
  pendingAssigneeUserId.value = assigneeUserId
  const index = availableTabs.value.findIndex(item => item.key === tab)
  if (index >= 0) {
    tabIndex.value = index
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-pms/pm/project/list/index')
}

/** 获得当前页签对应的工作项类型 */
function getWorkItemTabType() {
  return {
    requirement: PmsWorkItemType.REQUIREMENT,
    task: PmsWorkItemType.TASK,
    defect: PmsWorkItemType.DEFECT,
  }[activeTab.value]
}

/** 加载项目详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  detailData.value = await getProject(props.id)
  // 初始化页签：路由指定页签有效时使用，否则默认任务页
  const requested = props.tabs
  const index = availableTabs.value.findIndex(tab => tab.key === requested)
  tabIndex.value = index >= 0 ? index : Math.max(availableTabs.value.findIndex(tab => tab.key === 'task'), 0)
}

/** 星标或取消星标项目 */
async function handleCollect() {
  if (!detailData.value) {
    return
  }
  if (detailData.value.favoriteStatus) {
    await deleteProjectFavorite(detailData.value.id)
  } else {
    await createProjectFavorite(detailData.value.id)
  }
  detailData.value.favoriteStatus = !detailData.value.favoriteStatus
  toast.success(detailData.value.favoriteStatus ? '收藏成功' : '已取消收藏')
}

/** 更多操作选择 */
async function handleMoreSelect({ item: action }: { item: { name: string } }) {
  if (!detailData.value) {
    return
  }
  if (action.name === '项目设置') {
    uni.navigateTo({ url: `/pages-pms/pm/project/config/index?id=${detailData.value.id}` })
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认退出项目“${detailData.value.name}”吗？退出后将不能访问该项目，需要项目管理员重新邀请才能加入。`,
    })
  } catch {
    return
  }
  await exitProject(detailData.value.id)
  toast.success('已退出项目')
  uni.$emit('pms:pm:project:reload')
  handleBack()
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('pms:pm:project:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('pms:pm:project:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar :title="detailData?.name || '项目详情'" placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-24rpx pl-4rpx">
          <wd-icon name="arrow-left" size="38rpx" color="#333" @click="handleBack" />
          <wd-icon
            v-if="detailData?.memberStatus"
            :name="detailData.favoriteStatus ? 'star-fill' : 'star'"
            size="38rpx"
            :color="detailData.favoriteStatus ? '#fa8c16' : '#333'"
            @click="handleCollect"
          />
          <wd-icon v-if="moreActions.length" name="more-vertical" size="38rpx" color="#333" @click="moreVisible = true" />
        </view>
      </template>
    </wd-navbar>

    <template v-if="detailData">
      <!-- 项目页签 -->
      <view class="bg-white">
        <wd-tabs v-model="tabIndex" slidable="always">
          <wd-tab v-for="tab in availableTabs" :key="tab.key" :title="tab.title" />
        </wd-tabs>
      </view>

      <!-- 页签内容 -->
      <view class="min-h-0 flex-1">
        <OverviewSection
          v-if="activeTab === 'overview'"
          :key="`overview-${detailData.id}`"
          :project="detailData"
          :editable="editable"
          @open-tab="handleOpenTab"
        />
        <PlanningSection
          v-else-if="activeTab === 'planning'"
          :key="`planning-${detailData.id}`"
          :project-id="detailData.id"
          :project-type="detailData.type"
          :editable="editable"
        />
        <IterationSection
          v-else-if="activeTab === 'iteration'"
          :key="`iteration-${detailData.id}`"
          :project-id="detailData.id"
          :editable="editable"
        />
        <GanttSection
          v-else-if="activeTab === 'gantt'"
          :key="`gantt-${detailData.id}`"
          :project-id="detailData.id"
          :project-type="detailData.type"
          :editable="editable"
        />
        <WorklogSection
          v-else-if="activeTab === 'worklog'"
          :key="`worklog-${detailData.id}`"
          :project-id="detailData.id"
          :project-type="detailData.type"
          :editable="editable"
        />
        <WorkItemSection
          v-else
          :key="`workitem-${activeTab}-${detailData.id}`"
          :project-id="detailData.id"
          :project-type="detailData.type"
          :type="getWorkItemTabType()"
          :editable="editable"
          :initial-assignee-user-id="pendingAssigneeUserId"
        />
      </view>
    </template>

    <!-- 更多操作 -->
    <wd-action-sheet
      v-model="moreVisible"
      :actions="moreActions"
      @select="handleMoreSelect"
    />
  </view>
</template>
