<!-- 大屏列表页 -->
<script lang="ts" setup>
import type { AjReportPageReqVO, AjReportRespVO } from '@/api/report/ajreport/report'
import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { computed, onMounted, ref } from 'vue'
import { getDashboardPage } from '@/api/report/ajreport/dashboard'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import ReportCard from '../components/report-card.vue'
import ShareForm from '../share/components/share-form.vue'
import { AJ_DESIGN_PERMISSIONS, AJ_DESIGNER_REASON, AJ_VIEW_PERMISSIONS } from '../utils/constants'
import { useReportManage } from '../utils/manage'
import { buildDashboardUrl, useAdminWeb } from '../utils/web'
import CopyForm from './modules/copy-form.vue'
import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog() // 页面唯一的弹框实例，传给下面的组合式函数
const { openAdminWeb } = useAdminWeb(dialog)
const {
  config,
  canCreate,
  getActions,
  actionVisible,
  actionItem,
  copyVisible,
  shareVisible,
  openActions,
  handleCreate,
  handleAction,
} = useReportManage('dashboard', dialog)
const manageActions = computed(() => getActions()) // 卡片「更多」里按权限可用的操作
const list = ref<AjReportRespVO[]>([])
const queryParams = ref<AjReportPageReqVO>({})
const pagingRef = ref<any>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getDashboardPage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索列表 */
function handleQuery(data?: AjReportPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 在浏览器中打开管理后台的大屏查看页：大屏依赖 ECharts 等浏览器 DOM 组件，移动端不原生渲染 */
function handleView(item: AjReportRespVO) {
  openAdminWeb(buildDashboardUrl('viewer', item.code), '大屏查看页', '大屏需要浏览器渲染')
}

/** 在浏览器中打开管理后台的大屏设计器 */
function handleDesign(item: AjReportRespVO) {
  openAdminWeb(buildDashboardUrl('designer', item.code), '大屏设计器', AJ_DESIGNER_REASON)
}

/** 刷新列表：新增、编辑、复制、删除后 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 初始化 */
onMounted(() => {
  uni.$on(config.reloadEvent, handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off(config.reloadEvent, handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="数据大屏"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 无权限 -->
    <view
      v-if="!hasAccessByCodes(AJ_VIEW_PERMISSIONS.DASHBOARD)"
      class="flex flex-1 flex-col items-center px-48rpx pt-200rpx text-center"
    >
      <wd-icon name="lock" size="96rpx" color="#faad14" />
      <view class="mt-24rpx text-30rpx text-[#333]">
        暂无数据大屏查看权限
      </view>
      <view class="mt-12rpx text-26rpx text-[#999]">
        请联系管理员分配数据大屏的查询或设计权限
      </view>
    </view>

    <template v-else>
      <!-- 搜索组件 -->
      <SearchForm @search="handleQuery" @reset="handleReset" />

      <!-- 大屏列表 -->
      <z-paging
        ref="pagingRef"
        v-model="list"
        :fixed="false"
        class="min-h-0 flex-1"
        :default-page-size="10"
        :refresher-enabled="true"
        :inside-more="true"
        :loading-more-default-as-loading="true"
        empty-view-text="暂无大屏"
        @query="queryList"
      >
        <view class="p-24rpx">
          <ReportCard
            v-for="item in list"
            :key="item.id"
            :title="item.name"
            :code="item.code"
            icon="dashboard"
            :cover-url="item.picUrl"
          >
            <template #tags>
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </template>
            <view>更新时间：{{ formatDateTime(item.updateTime) || '-' }}</view>
            <template #actions>
              <wd-button v-if="manageActions.length" size="small" variant="plain" @click="openActions(item)">
                更多
              </wd-button>
              <wd-button
                v-if="hasAccessByCodes(AJ_DESIGN_PERMISSIONS.DASHBOARD)"
                size="small"
                variant="plain"
                @click="handleDesign(item)"
              >
                设计
              </wd-button>
              <wd-button size="small" type="primary" @click="handleView(item)">
                浏览器查看
              </wd-button>
            </template>
          </ReportCard>
        </view>
      </z-paging>

      <!-- 新增按钮 -->
      <!-- 弹层打开时隐藏，避免悬浮按钮盖住弹层底部按钮 -->
      <wd-fab v-if="canCreate() && !actionVisible && !copyVisible && !shareVisible" position="right-bottom" type="primary" :expandable="false" @click="handleCreate" />
      <!-- 更多操作菜单 -->
      <wd-action-sheet v-model="actionVisible" :actions="manageActions" @select="handleAction" />
      <!-- 复制弹窗 -->
      <CopyForm v-model="copyVisible" :source="actionItem" @success="handleRefresh" />
      <!-- 分享弹窗 -->
      <ShareForm v-model="shareVisible" :report="actionItem" />
    </template>
  </view>
</template>
