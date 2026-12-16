<!-- 工作流新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiWorkflowSaveReqVO } from '@/api/ai1/workflow'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { createWorkflow, getWorkflow, updateWorkflow } from '@/api/ai1/workflow'
import { useAccess } from '@/hooks/useAccess'
import { getIntDictOptions } from '@/hooks/useDict'
import { createDefaultWorkflowGraph, parseWorkflowGraph, stringifyWorkflowGraph, validateWorkflowGraph } from '@/pages-ai1/workflow/utils'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { createFormSchema } from '@/utils/wot'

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
const testVisible = ref(false)
const title = computed(() => `${props.id ? '编辑' : '新增'}工作流`)
const formRef = ref<FormInstance>()
const formData = ref<AiWorkflowSaveReqVO>(createDefaultForm())
const formLoading = ref(false)
const GRAPH_MODES = ['结构化', 'JSON'] // 编排编辑方式：结构化编辑、JSON 编辑
const graphMode = ref(GRAPH_MODES[0]) // 编排编辑方式
const formSchema = createFormSchema({
  code: [{ required: true, message: '流程标识不能为空' }],
  name: [{ required: true, message: '流程名称不能为空' }],
  graph: [
    { required: true, message: '工作流编排不能为空' },
    {
      validator: (value) => {
        try {
          const graph = JSON.parse(String(value))
          return graph && typeof graph === 'object' && !Array.isArray(graph)
            ? true
            : '工作流编排必须是 JSON 对象'
        } catch {
          return '工作流编排必须是合法 JSON'
        }
      },
    },
  ],
  status: [{ required: true, message: '状态不能为空' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/workflow/manager/index')
}

/** 加载工作流详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  formData.value = await getWorkflow(props.id)
  ensureGraphModeValid()
}

/** 编排 JSON 不合法时切换到 JSON 编辑 */
function ensureGraphModeValid() {
  const { error } = parseWorkflowGraph(formData.value.graph)
  if (error && graphMode.value === GRAPH_MODES[0]) {
    graphMode.value = GRAPH_MODES[1]
    toast.warning(`${error}，已切换到 JSON 编辑`)
  }
}

/** 切换编排方式 */
function handleGraphModeChange() {
  if (graphMode.value === GRAPH_MODES[0]) {
    ensureGraphModeValid()
  }
}

/** 校验编排：JSON 合法，且开始、结束等节点通过基础校验；不通过时提示并返回 false */
function checkGraph() {
  const { graph, error } = parseWorkflowGraph(formData.value.graph)
  const message = error || validateWorkflowGraph(graph)
  if (message) {
    toast.warning(message)
    return false
  }
  return true
}

/** 测试编辑中的编排：运行记录关联已保存的工作流，调试当前编排 */
async function handleTest() {
  if (!formData.value.id) {
    toast.warning('请先保存工作流，再调试')
    return
  }
  if (!checkGraph()) {
    return
  }
  testVisible.value = true
}

/** 提交表单 */
async function handleSubmit() {
  ensureGraphModeValid() // 编排不合法时切到 JSON，便于看到校验提示
  const { valid } = await formRef.value.validate()
  if (!valid || !checkGraph()) {
    return
  }
  formLoading.value = true
  try {
    if (props.id) {
      await updateWorkflow(formData.value)
      toast.success('修改成功')
    } else {
      await createWorkflow(formData.value)
      toast.success('新增成功')
    }
    uni.$emit('ai1:workflow:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 创建默认表单 */
function createDefaultForm(): AiWorkflowSaveReqVO {
  return {
    code: '',
    name: '',
    remark: '',
    graph: stringifyWorkflowGraph(createDefaultWorkflowGraph()), // 默认开始 → 内容模板 → 结束，可直接运行
    status: CommonStatusEnum.ENABLE,
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 工作流表单 -->
    <view class="pb-160rpx">
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="流程标识" title-width="210rpx" prop="code">
            <wd-input v-model="formData.code" clearable placeholder="请输入流程标识" />
          </wd-form-item>
          <wd-form-item title="流程名称" title-width="210rpx" prop="name">
            <wd-input v-model="formData.name" clearable placeholder="请输入流程名称" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="210rpx">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" clearable />
          </wd-form-item>
          <wd-form-item title="编排方式" title-width="210rpx" center>
            <wd-segmented v-model:value="graphMode" :options="GRAPH_MODES" @change="handleGraphModeChange" />
          </wd-form-item>
          <view class="px-32rpx pt-16rpx text-22rpx text-[#999] leading-36rpx">
            结构化模式以节点列表、选择连线替代画布拖拽；开始、内容模板、大模型、结束节点有表单，其余节点编辑配置 JSON，未编辑的字段原样保留
          </view>
          <view v-show="graphMode === GRAPH_MODES[0]" class="bg-[#f5f6f7]">
            <GraphEditor v-model="formData.graph" />
          </view>
          <wd-form-item v-show="graphMode === GRAPH_MODES[1]" title="编排 JSON" title-width="210rpx" prop="graph">
            <wd-textarea
              v-model="formData.graph"
              placeholder="请输入工作流编排 JSON"
              :maxlength="-1"
              auto-height
              clearable
            />
          </wd-form-item>
          <wd-form-item title="状态" title-width="210rpx" prop="status" center>
            <wd-radio-group v-model="formData.status" type="button">
              <wd-radio v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)" :key="dict.value" :value="dict.value">
                {{ dict.label }}
              </wd-radio>
            </wd-radio-group>
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['ai1:workflow:test'])"
          class="flex-1"
          variant="plain"
          @click="handleTest"
        >
          测试
        </wd-button>
        <wd-button class="flex-1" type="primary" :loading="formLoading" @click="handleSubmit">
          保存
        </wd-button>
      </view>
    </view>

    <!-- 工作流测试：调试编辑中的编排 -->
    <TestForm
      v-model="testVisible"
      :workflow-id="formData.id"
      :graph="formData.graph"
      :name="formData.name"
      :code="formData.code"
    />
  </view>
</template>
