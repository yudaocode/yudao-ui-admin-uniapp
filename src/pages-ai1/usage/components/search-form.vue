<template>
  <!-- 搜索框入口 -->
  <view @click="!disabled && (visible = true)">
    <wd-search :placeholder="placeholder" hide-cancel disabled />
  </view>

  <!-- 搜索弹窗 -->
  <wd-popup
    v-model="visible"
    position="top"
    :custom-style="getTopPopupStyle()"
    :modal-style="getTopPopupModalStyle()"
    :lazy-render="false"
    @close="visible = false"
  >
    <view class="yd-search-form-container">
      <yd-search-date-range v-model="formData.beginTime" label="时间范围" />
      <AgentSearchPicker ref="agentPickerRef" v-model="formData.agentId" label="Agent" ignore-load-error />
      <yd-search-picker
        v-model="formData.modelId"
        label="模型"
        :columns="modelList"
        label-key="name"
        value-key="id"
        all-option
      />
      <UserSearchPicker ref="userPickerRef" v-model="formData.userId" label="用户" placeholder="请选择用户" />
      <view class="yd-search-form-actions">
        <wd-button class="flex-1" variant="plain" :disabled="disabled" @click="handleReset">
          重置
        </wd-button>
        <wd-button class="flex-1" type="primary" :disabled="disabled" @click="handleSearch">
          搜索
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import type { AiModel } from '@/api/ai1/model/model'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, reactive, ref } from 'vue'
import { getModelSimpleList } from '@/api/ai1/model/model'
import UserSearchPicker from '@/components/system-select/user-search-picker.vue'
import AgentSearchPicker from '@/pages-ai1/agent/components/agent-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { AiModelTypeEnum } from '@/utils/constants'
import { formatDate, formatDateRange } from '@/utils/date'

const props = defineProps<{
  agentId?: number // 预选的 Agent 编号
  defaultBeginTime: [number, number] // 默认时间范围（毫秒时间戳）
  disabled?: boolean // 查询期间禁用筛选提交
}>()

const emit = defineEmits<{
  search: [data: Record<string, any>]
  reset: []
}>()

const toast = useToast()
const visible = ref(false) // 搜索弹窗显示状态
const agentPickerRef = ref<InstanceType<typeof AgentSearchPicker>>() // Agent 选择器引用
const userPickerRef = ref<InstanceType<typeof UserSearchPicker>>() // 用户选择器引用
const modelList = ref<AiModel[]>([]) // 对话模型选项
const formData = reactive({
  beginTime: [props.defaultBeginTime[0], props.defaultBeginTime[1]] as [number | undefined, number | undefined],
  agentId: props.agentId as number | undefined,
  modelId: undefined as number | undefined,
  userId: undefined as number | undefined,
}) // 搜索表单数据

const placeholder = computed(() => { // 搜索栏摘要文案
  const conditions: string[] = []
  if (formData.beginTime[0] && formData.beginTime[1]) {
    conditions.push(`时间:${formatDate(formData.beginTime[0])}~${formatDate(formData.beginTime[1])}`)
  }
  if (formData.agentId !== undefined) {
    conditions.push(`Agent:${agentPickerRef.value?.format(formData.agentId) || formData.agentId}`)
  }
  if (formData.modelId !== undefined) {
    conditions.push(`模型:${modelList.value.find(item => item.id === formData.modelId)?.name || formData.modelId}`)
  }
  if (formData.userId) {
    conditions.push(`用户:${userPickerRef.value?.format(formData.userId) || formData.userId}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '筛选用量分析'
})

/** 搜索按钮操作：校验时间范围完整且开始不晚于结束 */
function handleSearch() {
  if (props.disabled) {
    return
  }
  const beginTime = formatDateRange(formData.beginTime)
  if (!beginTime) {
    toast.warning('请选择时间范围')
    return
  }
  if (beginTime[0] > beginTime[1]) {
    toast.warning('开始日期不能晚于结束日期')
    return
  }
  visible.value = false
  emit('search', {
    beginTime,
    agentId: formData.agentId,
    modelId: formData.modelId,
    userId: formData.userId,
  })
}

/** 重置按钮操作：清空筛选，时间范围回到默认近 7 天 */
function handleReset() {
  if (props.disabled) {
    return
  }
  formData.beginTime = [props.defaultBeginTime[0], props.defaultBeginTime[1]]
  formData.agentId = undefined
  formData.modelId = undefined
  formData.userId = undefined
  visible.value = false
  emit('reset')
}

/** 初始化 */
onMounted(async () => {
  modelList.value = await getModelSimpleList(AiModelTypeEnum.CHAT).catch(() => [])
})
</script>
