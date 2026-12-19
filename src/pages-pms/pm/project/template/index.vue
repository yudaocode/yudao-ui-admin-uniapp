<!-- 项目模板列表页 -->
<script lang="ts" setup>
import type { PmsProjectTemplatePageReqVO, PmsProjectTemplateRespVO } from '@/api/pms/pm/project/template'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteProjectTemplate, getProjectTemplatePage } from '@/api/pms/pm/project/template'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getDictLabel } from '@/hooks/useDict'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const list = ref<PmsProjectTemplateRespVO[]>([])
const pagingRef = ref<ZPagingRef<PmsProjectTemplateRespVO>>()
const queryParams = ref<PmsProjectTemplatePageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getProjectTemplatePage({ ...queryParams.value, pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data: PmsProjectTemplatePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery({})
}

/** 新增项目模板 */
function handleForm() {
  uni.navigateTo({ url: '/pages-pms/pm/project/template/form/index' })
}

/** 编辑项目模板 */
function handleEdit(item: PmsProjectTemplateRespVO) {
  if (!hasAccessByCodes(['pms:pm:project-template:update'])) {
    return
  }
  uni.navigateTo({ url: `/pages-pms/pm/project/template/form/index?id=${item.id}` })
}

/** 删除项目模板 */
async function handleDelete(item: PmsProjectTemplateRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: `确认删除模板“${item.name}”吗？` })
  } catch {
    return
  }
  await deleteProjectTemplate(item.id)
  toast.success('删除成功')
  handleRefresh()
}

/** 初始化 */
onMounted(() => {
  uni.$on('pms:pm:project-template:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('pms:pm:project-template:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="项目模板"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :refresher-enabled="true"
      empty-view-text="暂无项目模板"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleEdit(item)"
        >
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.name }}
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view class="mb-12rpx text-28rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">项目类型：</text>{{ getDictLabel(DICT_TYPE.PMS_PROJECT_TYPE, item.projectType) }}
          </view>
          <view class="mb-12rpx flex flex-wrap items-center gap-8rpx">
            <text class="text-28rpx text-[#999]">事项类型：</text>
            <wd-tag v-for="type in item.itemTypes" :key="type" type="primary" plain>
              {{ getDictLabel(DICT_TYPE.PMS_WORK_ITEM_TYPE, type) }}
            </wd-tag>
          </view>
          <view class="flex items-center justify-between text-28rpx text-[#666]">
            <text>状态 {{ item.statuses.length }} · 看板列 {{ item.boards.length }}</text>
            <text class="shrink-0 text-[#999]">{{ formatDateTime(item.createTime) }}</text>
          </view>
          <view class="mt-16rpx flex justify-end gap-16rpx">
            <wd-button
              v-if="hasAccessByCodes(['pms:pm:project-template:update'])"
              size="small" variant="plain"
              @click.stop="handleEdit(item)"
            >
              编辑
            </wd-button>
            <wd-button
              v-if="hasAccessByCodes(['pms:pm:project-template:delete'])"
              size="small" type="danger" variant="plain"
              @click.stop="handleDelete(item)"
            >
              删除
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['pms:pm:project-template:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
