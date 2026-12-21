<!-- 工作流新增和设计表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiWorkflowResourceNames, AiWorkflowSaveReqVO, AiWorkflowValidateRespVO } from '@/api/ai/workflow'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref, watch } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createWorkflow, getWorkflow, updateWorkflow, validateWorkflow } from '@/api/ai/workflow'
import { useAccess } from '@/hooks/useAccess'
import { getIntDictOptions } from '@/hooks/useDict'
import {
  createDefaultWorkflowGraph,
  parseWorkflowGraph,
  pickWorkflowResourceNames,
  stringifyWorkflowGraph,
  validateWorkflowGraph,
  WORKFLOW_COPY_NAME_SUFFIX,
  WORKFLOW_NAME_MAX_LENGTH,
} from '@/pages-ai/workflow/utils'
import { navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

import GraphEditor from '../components/graph-editor.vue'
import NodeDebugPopup from '../components/node-debug-popup.vue'
import PublishForm from '../components/publish-form.vue'
import TestForm from '../components/test-form.vue'

const props = defineProps<{
  id?: number | any
  copyId?: string // 复制的来源工作流编号：自己的读草稿，他人已公开的读线上版本
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const AUTO_SAVE_DELAY_MS = 3000 // 停止修改多久后自动保存草稿
const GRAPH_MODES = ['结构化', 'JSON'] // 编排编辑方式：结构化编辑、JSON 编辑

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const formRef = ref<FormInstance>()
const title = computed(() => `${formData.value.id ? '设计' : '新增'}工作流`)
const formData = ref<AiWorkflowSaveReqVO>(createDefaultForm())
const formLoading = ref(false)
const loaded = ref(false) // 详情（或复制来源）加载完成
const version = ref<number | null>() // 线上版本号；为空表示还没有发布
const draftChanged = ref(false) // 草稿是否有未发布的修改
const loadedGraph = ref('') // 最近一次加载或保存的草稿，用于判断草稿是否有未发布的修改
const resourceNames = ref<AiWorkflowResourceNames>() // 加载的编排中引用资源的名称，只用于节点摘要显示，不提交
const savedSnapshot = ref('') // 最近一次保存（或加载完成）时的表单快照
const savedTime = ref<number>() // 最近一次保存成功的时间
const savedAuto = ref(false) // 最近一次保存是否为自动保存
const saveFailed = ref(false) // 最近一次自动保存是否失败
const autoSaveSkipped = ref<string>() // 最近一次自动保存因基础校验没通过而跳过的原因
const graphMode = ref(GRAPH_MODES[0])
const testVisible = ref(false)
const publishVisible = ref(false)
const moreVisible = ref(false)
const nodeDebugVisible = ref(false)
const debugNodeId = ref<string>() // 试跑的节点
const validateVisible = ref(false)
const validateErrors = ref<AiWorkflowValidateRespVO['errors']>([]) // 校验错误：后端完整校验 + 前端基础校验
let autoSaveTimer: ReturnType<typeof setTimeout> | undefined

const dirty = computed(() => loaded.value && getSnapshot() !== savedSnapshot.value) // 有未保存的修改
const saveStatusText = computed(() => {
  if (!loaded.value) {
    return ''
  }
  if (formLoading.value) {
    return '保存中…'
  }
  if (saveFailed.value) {
    return '自动保存失败，请手动保存'
  }
  if (dirty.value && autoSaveSkipped.value) {
    return `未自动保存：${autoSaveSkipped.value}`
  }
  if (dirty.value) {
    return formData.value.id ? '有未保存的修改' : '尚未保存'
  }
  if (savedTime.value) {
    return `${formatDate(savedTime.value, 'HH:mm')} ${savedAuto.value ? '自动保存' : '已保存'}`
  }
  return formData.value.id ? '' : '尚未保存'
})
const moreActions = computed(() => {
  const actions: Array<{ name: string, key: string, disabled?: boolean }> = [
    { name: '校验', key: 'validate' },
  ]
  if (formData.value.id && hasAccessByCodes(['ai:workflow:query', 'ai:workflow:manage'])) {
    actions.push({ name: '版本', key: 'version' }, { name: '运行记录', key: 'records' })
  }
  return actions
}) // 「更多」操作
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

/** 表单快照：名称、标识、状态、备注、编排，用于判断有没有未保存的修改 */
function getSnapshot() {
  const data = formData.value
  return JSON.stringify([data.name || '', data.code || '', data.status, data.remark || '', data.graph || ''])
}

/** 返回上一页；有未保存的修改时先确认 */
async function handleBack() {
  if (dirty.value) {
    try {
      await dialog.confirm({ title: '提示', msg: '有未保存的修改，确定离开吗？' })
    } catch {
      return
    }
  }
  cancelAutoSave()
  navigateBackPlus('/pages-ai/workflow/index')
}

/** 加载工作流详情；复制时带入来源的名称（加后缀）、备注和编排，标识由用户填写 */
async function getDetail() {
  const id = parseId(props.id)
  const copyId = parseId(props.copyId)
  if ((props.id != null && !id) || (props.copyId != null && !copyId)) {
    navigateBackPlus('/pages-ai/workflow/index')
    return
  }
  try {
    if (id) {
      const data = await getWorkflow(id)
      formData.value = {
        id: data.id,
        code: data.code,
        name: data.name,
        remark: data.remark,
        graph: data.graph || '',
        status: data.status,
      }
      version.value = data.version
      draftChanged.value = !!data.draftChanged
      loadedGraph.value = data.graph || ''
      resourceNames.value = pickWorkflowResourceNames(data)
    } else if (copyId) {
      const data = await getWorkflow(copyId, true)
      formData.value.name = data.name.slice(0, WORKFLOW_NAME_MAX_LENGTH - WORKFLOW_COPY_NAME_SUFFIX.length) + WORKFLOW_COPY_NAME_SUFFIX
      formData.value.remark = data.remark
      formData.value.graph = data.graph || ''
      resourceNames.value = pickWorkflowResourceNames(data)
    }
  } catch {
    navigateBackPlus('/pages-ai/workflow/index')
    return
  }
  // 复制、新建时以默认表单为未保存状态，避免离开时漏掉确认
  savedSnapshot.value = id ? getSnapshot() : ''
  loaded.value = true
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

/** 编排的基础校验：JSON 合法，且开始、结束等节点通过基础校验；通过时返回空 */
function getGraphError() {
  const { graph, error } = parseWorkflowGraph(formData.value.graph)
  return error || validateWorkflowGraph(graph)
}

/** 取消还没执行的自动保存 */
function cancelAutoSave() {
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer)
    autoSaveTimer = undefined
  }
}

/**
 * 保存草稿
 *
 * @param auto 是否为自动保存：基本信息、编排的基础校验没有通过时直接跳过，不提示
 * @return 是否保存成功
 */
async function saveWorkflow(auto = false) {
  cancelAutoSave()
  if (formLoading.value) {
    return false
  }
  // 校验基本信息与编排：只做基础校验，拓扑、引用等完整校验在「校验」「发布」「调试」时由后端负责
  if (auto) {
    const error = !formData.value.name || !formData.value.code ? '请先完善基本信息' : getGraphError()
    autoSaveSkipped.value = error
    if (error) {
      return false
    }
  } else {
    ensureGraphModeValid() // 编排不合法时切到 JSON，便于看到校验提示
    const { valid } = await formRef.value.validate()
    if (!valid) {
      return false
    }
    const error = getGraphError()
    if (error) {
      toast.warning(error)
      return false
    }
  }

  // 提交请求
  formLoading.value = true
  const snapshot = getSnapshot()
  try {
    if (formData.value.id) {
      await updateWorkflow(formData.value)
      // 草稿与已加载的不同时，标记为有未发布的修改
      if (formData.value.graph !== loadedGraph.value) {
        loadedGraph.value = formData.value.graph
        draftChanged.value = true
      }
    } else {
      formData.value.id = await createWorkflow(formData.value)
      loadedGraph.value = formData.value.graph
    }
    savedSnapshot.value = snapshot
    savedTime.value = Date.now()
    savedAuto.value = auto
    saveFailed.value = false
    autoSaveSkipped.value = undefined
    uni.$emit('ai1:workflow:reload')
    return true
  } catch {
    saveFailed.value = auto
    return false
  } finally {
    formLoading.value = false
  }
}

/** 保存：停留在设计页，新建的工作流保存后可以继续调试、发布 */
async function handleSubmit() {
  if (await saveWorkflow()) {
    toast.success('保存成功')
  }
}

/** 调试编辑中的编排：运行记录关联已保存的工作流 */
function handleTest() {
  if (!formData.value.id) {
    toast.warning('新建的工作流需先保存，保存后才能调试')
    return
  }
  const error = getGraphError()
  if (error) {
    toast.warning(error)
    return
  }
  testVisible.value = true
}

/** 单节点试跑：按当前编排（可未保存）只执行一个节点 */
function handleDebugNode(nodeId: string) {
  if (!formData.value.id) {
    toast.warning('新建的工作流需先保存，保存后才能试跑节点')
    return
  }
  debugNodeId.value = nodeId
  nodeDebugVisible.value = true
}

/** 校验当前编排：有校验权限时以后端的完整校验为准，前端基础校验的错误后端没有报出时追加在后面 */
async function handleValidate() {
  const localError = getGraphError()
  let errors: AiWorkflowValidateRespVO['errors'] = []
  if (hasAccessByCodes(['ai:workflow:create', 'ai:workflow:update']) && !parseWorkflowGraph(formData.value.graph).error) {
    try {
      toast.loading('校验中...')
      errors = (await validateWorkflow({ graph: formData.value.graph })).errors || []
    } finally {
      toast.close()
    }
  }
  if (localError && !errors.some(item => item.message === localError)) {
    errors = [...errors, { message: localError }]
  }
  if (errors.length === 0) {
    toast.success('校验通过')
    return
  }
  validateErrors.value = errors
  validateVisible.value = true
}

/** 发布：先保存草稿，再打开发布弹层（发布的是已保存的草稿） */
async function handlePublish() {
  if (await saveWorkflow()) {
    publishVisible.value = true
  }
}

/** 发布成功：更新线上版本号 */
function handlePublished(value: number) {
  version.value = value
  draftChanged.value = false
  uni.$emit('ai1:workflow:reload')
}

/** 选择「更多」操作 */
function handleMoreSelect({ item }: { item: { key: string } }) {
  const id = formData.value.id
  if (item.key === 'validate') {
    handleValidate()
    return
  }
  if (!id) {
    return
  }
  if (item.key === 'version') {
    const query = [
      `workflowId=${id}`,
      `name=${encodeURIComponent(formData.value.name)}`,
      version.value ? `onlineVersion=${version.value}` : '',
      'restorable=1',
    ].filter(Boolean).join('&')
    uni.navigateTo({ url: `/pages-ai/workflow/version/index?${query}` })
  } else if (item.key === 'records') {
    uni.navigateTo({ url: `/pages-ai/workflow/run/index?workflowId=${id}&name=${encodeURIComponent(formData.value.name)}` })
  }
}

/** 已把版本恢复为草稿：按恢复后的草稿重新加载编排 */
function handleRestored(data: { workflowId: number, version: number, graph: string, resourceNames?: AiWorkflowResourceNames }) {
  if (data.workflowId !== formData.value.id) {
    return
  }
  cancelAutoSave()
  formData.value.graph = data.graph
  resourceNames.value = data.resourceNames
  loadedGraph.value = data.graph
  draftChanged.value = data.version !== version.value
  savedSnapshot.value = getSnapshot()
  saveFailed.value = false
  autoSaveSkipped.value = undefined
  ensureGraphModeValid()
}

/** 有修改时：已保存过的工作流在停止修改一段时间后自动保存草稿；改回已保存的样子时不再自动保存 */
watch(getSnapshot, () => {
  cancelAutoSave()
  saveFailed.value = false
  if (dirty.value && formData.value.id && hasAccessByCodes(['ai:workflow:update'])) {
    autoSaveTimer = setTimeout(() => saveWorkflow(true), AUTO_SAVE_DELAY_MS)
  }
})

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:workflow:restored', handleRestored)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:workflow:restored', handleRestored)
  cancelAutoSave()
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

    <!-- 发布状态、保存状态 -->
    <view v-if="loaded" class="flex flex-wrap items-center gap-12rpx bg-white px-32rpx py-16rpx">
      <template v-if="formData.id">
        <wd-tag v-if="version" type="success" variant="light">
          已发布 v{{ version }}
        </wd-tag>
        <wd-tag v-else variant="light">
          未发布
        </wd-tag>
        <wd-tag v-if="version && draftChanged" type="warning" variant="light">
          草稿有未发布修改
        </wd-tag>
      </template>
      <text v-if="saveStatusText" class="text-22rpx" :class="saveFailed ? 'text-[#f5222d]' : 'text-[#999]'">
        {{ saveStatusText }}
      </text>
    </view>

    <!-- 工作流表单 -->
    <view class="pb-160rpx">
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="流程标识" title-width="210rpx" prop="code">
            <wd-input v-model="formData.code" clearable placeholder="请输入流程标识" />
          </wd-form-item>
          <wd-form-item title="流程名称" title-width="210rpx" prop="name">
            <wd-input v-model="formData.name" clearable :maxlength="WORKFLOW_NAME_MAX_LENGTH" placeholder="请输入流程名称" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="210rpx">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" clearable />
          </wd-form-item>
          <wd-form-item title="编排方式" title-width="210rpx" center>
            <wd-segmented v-model:value="graphMode" :options="GRAPH_MODES" @change="handleGraphModeChange" />
          </wd-form-item>
          <view class="px-32rpx pt-16rpx text-22rpx text-[#999] leading-36rpx">
            结构化模式以节点列表、选择连线替代画布拖拽；开始、内容模板、大模型、意图识别、结束节点有表单，其余节点编辑配置 JSON，未编辑的字段原样保留
          </view>
          <view v-show="graphMode === GRAPH_MODES[0]" class="bg-[#f5f6f7]">
            <GraphEditor
              v-model="formData.graph"
              :resource-names="resourceNames"
              :debuggable="hasAccessByCodes(['ai:workflow:test'])"
              @debug-node="handleDebugNode"
            />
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
        <wd-button class="flex-1" variant="plain" @click="moreVisible = true">
          更多
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['ai:workflow:test'])"
          class="flex-1"
          variant="plain"
          @click="handleTest"
        >
          调试
        </wd-button>
        <wd-button
          v-if="formData.id && hasAccessByCodes(['ai:workflow:update'])"
          class="flex-1"
          type="success"
          @click="handlePublish"
        >
          发布
        </wd-button>
        <wd-button class="flex-1" type="primary" :loading="formLoading" @click="handleSubmit">
          保存
        </wd-button>
      </view>
    </view>

    <!-- 更多操作 -->
    <wd-action-sheet v-model="moreVisible" :actions="moreActions" cancel-text="取消" @select="handleMoreSelect" />

    <!-- 校验结果 -->
    <wd-popup
      v-model="validateVisible"
      position="bottom"
      root-portal
      safe-area-inset-bottom
      custom-style="border-radius: 32rpx 32rpx 0 0; max-height: 70vh; overflow-y: auto;"
    >
      <view class="px-24rpx pb-32rpx pt-24rpx">
        <view class="mb-20rpx flex items-center justify-between">
          <text class="text-32rpx text-[#222] font-semibold">校验未通过（{{ validateErrors.length }}）</text>
          <wd-icon name="close" size="36rpx" color="#999" @click="validateVisible = false" />
        </view>
        <view
          v-for="(item, index) in validateErrors"
          :key="index"
          class="mb-12rpx rounded-12rpx bg-[#fff1f0] p-20rpx text-24rpx text-[#f5222d] leading-36rpx"
        >
          <view class="break-all">
            {{ index + 1 }}. {{ item.message }}
          </view>
          <view v-if="item.nodeId || item.edgeId || item.field" class="mt-4rpx break-all text-22rpx text-[#999]">
            {{ [item.nodeId ? `节点 ${item.nodeId}` : '', item.edgeId ? `连线 ${item.edgeId}` : '', item.field ? `字段 ${item.field}` : ''].filter(Boolean).join(' · ') }}
          </view>
        </view>
      </view>
    </wd-popup>

    <!-- 调试编辑中的编排 -->
    <TestForm
      v-model="testVisible"
      :workflow-id="formData.id"
      :graph="formData.graph"
      :name="formData.name"
      :code="formData.code"
    />

    <!-- 单节点试跑 -->
    <NodeDebugPopup
      v-model="nodeDebugVisible"
      :workflow-id="formData.id"
      :graph="formData.graph"
      :node-id="debugNodeId"
    />

    <!-- 发布 -->
    <PublishForm v-model="publishVisible" :workflow-id="formData.id" @success="handlePublished" />
  </view>
</template>
