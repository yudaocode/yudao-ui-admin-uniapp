<!-- 工作流详情页 -->
<script lang="ts" setup>
import type { AiWorkflowRespVO } from '@/api/ai/workflow'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteWorkflow, getWorkflow, updateWorkflowPublicStatus } from '@/api/ai/workflow'
import { useAccess } from '@/hooks/useAccess'
import { isWorkflowRunnable, pickWorkflowResourceNames } from '@/pages-ai/workflow/utils'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatJson } from '@/utils/format'
import { parseId } from '@/utils/id'

import GraphEditor from '../components/graph-editor.vue'
import VersionRunForm from '../components/version-run-form.vue'

const props = defineProps<{
  id?: number | any
  scene?: string // manager：控制台查看，版本只读，可下架；默认为「我的」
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
const detailData = ref<AiWorkflowRespVO>()
const deleting = ref(false)
const runVisible = ref(false)
const moreVisible = ref(false)

const isManager = computed(() => props.scene === 'manager')
const resourceNames = computed(() => pickWorkflowResourceNames(detailData.value)) // 编排中引用资源的名称
const moreActions = computed(() => {
  const data = detailData.value
  if (!data) {
    return []
  }
  const actions: Array<{ name: string, key: string, color?: string, disabled?: boolean }> = []
  if (hasAccessByCodes(['ai:workflow:query', 'ai:workflow:manage'])) {
    actions.push({ name: '运行记录', key: 'records' }, { name: '版本', key: 'version' })
  }
  // 控制台只保留查询与下架
  if (isManager.value) {
    if (data.publicStatus) {
      actions.push({ name: '下架', key: 'private', color: '#f5222d' })
    }
    return actions
  }
  if (hasAccessByCodes(['ai:workflow:create'])) {
    actions.push({ name: '复制', key: 'copy' })
  }
  if (hasAccessByCodes(['ai:workflow:update'])) {
    actions.push(data.publicStatus
      ? { name: '取消公开', key: 'private' }
      : { name: '公开到广场', key: 'public', disabled: !data.version })
  }
  if (hasAccessByCodes(['ai:workflow:delete'])) {
    actions.push({ name: '删除', key: 'delete', color: '#f5222d' })
  }
  return actions
}) // 「更多」操作

/** 返回上一页 */
function handleBack() {
  navigateBackPlus(isManager.value ? '/pages-ai/workflow/manager/index' : '/pages-ai/workflow/index')
}

/** 加载工作流详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getWorkflow(id)
  } finally {
    toast.close()
  }
}

/** 设计工作流 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-ai/workflow/form/index?id=${id}` })
}

/** 选择「更多」操作 */
function handleMoreSelect({ item }: { item: { key: string } }) {
  const data = detailData.value
  if (!data) {
    return
  }
  switch (item.key) {
    case 'records':
      uni.navigateTo({ url: `/pages-ai/workflow/run/index?workflowId=${data.id}&name=${encodeURIComponent(data.name)}` })
      break
    case 'version': {
      const query = [
        `workflowId=${data.id}`,
        `name=${encodeURIComponent(data.name)}`,
        data.version ? `onlineVersion=${data.version}` : '',
        isManager.value ? '' : 'restorable=1',
      ].filter(Boolean).join('&')
      uni.navigateTo({ url: `/pages-ai/workflow/version/index?${query}` })
      break
    }
    case 'copy':
      uni.navigateTo({ url: `/pages-ai/workflow/form/index?copyId=${data.id}` })
      break
    case 'public':
      return handlePublicStatus(true)
    case 'private':
      return handlePublicStatus(false)
    case 'delete':
      return handleDelete()
  }
}

/** 公开到广场、取消公开；控制台为下架 */
async function handlePublicStatus(publicStatus: boolean) {
  const data = detailData.value
  if (!data) {
    return
  }
  let msg = publicStatus
    ? `确认把工作流【${data.name}】公开到广场吗？公开后同租户用户可以运行、复制它的线上版本。`
    : `确认取消公开工作流【${data.name}】吗？取消后其他用户不能再运行、复制。`
  if (isManager.value) {
    msg = `确认把工作流【${data.name}】从广场下架吗？下架后其他用户不能再运行、复制，所有者可以重新公开。`
  }
  try {
    await dialog.confirm({ title: '提示', msg })
  } catch {
    return
  }
  await updateWorkflowPublicStatus(data.id, publicStatus)
  toast.success(isManager.value ? '已下架' : publicStatus ? '已公开到广场' : '已取消公开')
  uni.$emit('ai1:workflow:reload')
  await getDetail()
}

/** 删除工作流 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: `是否确认删除工作流【${detailData.value?.name}】？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteWorkflow(id)
    toast.success('删除成功')
    uni.$emit('ai1:workflow:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 格式化工作流编排 */
function formatGraph(graph?: string) {
  if (!graph) {
    return ''
  }
  try {
    return formatJson(JSON.parse(graph))
  } catch {
    return graph
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:workflow:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:workflow:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="工作流详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view class="pb-160rpx">
      <wd-cell-group border>
        <wd-cell title="编号" :value="detailData?.id" />
        <wd-cell title="流程标识" :value="detailData?.code" />
        <wd-cell title="流程名称" :value="detailData?.name" />
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="发布状态">
          <view v-if="detailData" class="flex flex-wrap justify-end gap-8rpx">
            <wd-tag v-if="detailData.version" type="success" variant="light">
              已发布 v{{ detailData.version }}
            </wd-tag>
            <wd-tag v-else variant="light">
              未发布
            </wd-tag>
            <wd-tag v-if="detailData.version && detailData.draftChanged" type="warning" variant="light">
              草稿有未发布修改
            </wd-tag>
          </view>
        </wd-cell>
        <wd-cell title="公开状态" :value="detailData ? (detailData.publicStatus ? '已公开' : '未公开') : ''" />
        <wd-cell v-if="isManager" title="所属用户" :value="detailData?.userNickname || detailData?.userId" />
        <wd-cell title="节点 / 连线" :value="detailData ? `${detailData.nodeCount ?? 0} / ${detailData.edgeCount ?? 0}` : ''" />
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="编排概览" />
        <view class="bg-[#f5f6f7]">
          <GraphEditor :model-value="detailData?.graph" :resource-names="resourceNames" readonly />
        </view>
        <wd-cell title="编排 JSON">
          <view class="whitespace-pre-wrap break-all text-26rpx text-[#666]">
            {{ formatGraph(detailData?.graph) }}
          </view>
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
        <wd-cell title="更新时间" :value="formatDateTime(detailData?.updateTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="!isManager && hasAccessByCodes(['ai:workflow:update'])"
          class="flex-1"
          type="warning"
          @click="handleEdit"
        >
          设计
        </wd-button>
        <wd-button
          v-if="!isManager && hasAccessByCodes(['ai:workflow:test'])"
          class="flex-1"
          type="primary"
          :disabled="!isWorkflowRunnable(detailData)"
          @click="runVisible = true"
        >
          运行
        </wd-button>
        <wd-button class="flex-1" variant="plain" :loading="deleting" :disabled="!detailData" @click="moreVisible = true">
          更多
        </wd-button>
      </view>
    </view>

    <!-- 更多操作 -->
    <wd-action-sheet v-model="moreVisible" :actions="moreActions" cancel-text="取消" @select="handleMoreSelect" />

    <!-- 正式运行 -->
    <VersionRunForm v-model="runVisible" :workflow="detailData" />
  </view>
</template>
