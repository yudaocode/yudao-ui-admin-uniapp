<!-- 工作流详情页 -->
<script lang="ts" setup>
import type { AiWorkflowRespVO } from '@/api/ai1/workflow'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteWorkflow, getWorkflow } from '@/api/ai1/workflow'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatJson } from '@/utils/format'

import GraphEditor from '../components/graph-editor.vue'
import TestForm from '../components/test-form.vue'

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
const detailData = ref<AiWorkflowRespVO>()
const deleting = ref(false)
const testVisible = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/workflow/manager/index')
}

/** 加载工作流详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getWorkflow(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑工作流 */
function handleEdit() {
  uni.navigateTo({
    url: `/pages-ai1/workflow/form/index?id=${props.id}`,
  })
}

/** 删除工作流 */
async function handleDelete() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该工作流吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteWorkflow(props.id)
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
    return '-'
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
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="工作流详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="编号" :value="detailData?.id || '-'" />
        <wd-cell title="流程标识" :value="detailData?.code || '-'" />
        <wd-cell title="流程名称" :value="detailData?.name || '-'" />
        <wd-cell title="状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="编排概览" />
        <view class="bg-[#f5f6f7]">
          <GraphEditor :model-value="detailData?.graph" readonly />
        </view>
        <wd-cell title="编排 JSON">
          <view class="whitespace-pre-wrap break-all text-26rpx text-[#666]">
            {{ formatGraph(detailData?.graph) }}
          </view>
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['ai1:workflow:update'])"
          class="flex-1"
          type="warning"
          @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['ai1:workflow:test'])"
          class="flex-1"
          type="primary"
          @click="testVisible = true"
        >
          测试
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['ai1:workflow:delete'])"
          class="flex-1"
          type="danger"
          :loading="deleting"
          @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>

    <!-- 工作流测试 -->
    <TestForm
      v-model="testVisible"
      :workflow-id="detailData?.id"
      :name="detailData?.name"
      :code="detailData?.code"
    />
  </view>
</template>
