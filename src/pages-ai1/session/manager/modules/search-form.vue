<script lang="ts" setup>
import type { AiSessionPageReqVO } from '@/api/ai1/session'

import { computed, reactive, ref } from 'vue'

import UserSearchPicker from '@/components/system-select/user-search-picker.vue'
import AgentSearchPicker from '@/pages-ai1/agent/components/agent-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const props = defineProps<{
  agentId?: number // 预选的 Agent 编号：从 Agent 管理跳转时带入
  disabled?: boolean // 查询期间禁用重新提交筛选
}>()

const emit = defineEmits<{
  search: [data: AiSessionPageReqVO]
  reset: []
}>()

const visible = ref(false)
const agentPickerRef = ref<InstanceType<typeof AgentSearchPicker>>()
const userPickerRef = ref<InstanceType<typeof UserSearchPicker>>()
const formData = reactive({
  agentId: props.agentId as number | undefined,
  title: undefined as string | undefined,
  userId: undefined as number | undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.agentId) {
    conditions.push(`Agent:${agentPickerRef.value?.format(formData.agentId) || formData.agentId}`)
  }
  if (formData.title) {
    conditions.push(`标题:${formData.title}`)
  }
  if (formData.userId) {
    conditions.push(`用户:${userPickerRef.value?.format(formData.userId) || formData.userId}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索会话'
})

/** 搜索按钮操作 */
function handleSearch() {
  if (props.disabled) {
    return
  }
  visible.value = false
  emit('search', {
    agentId: formData.agentId,
    title: formData.title || undefined,
    userId: formData.userId,
  })
}

/** 重置按钮操作 */
function handleReset() {
  if (props.disabled) {
    return
  }
  formData.agentId = undefined
  formData.title = undefined
  formData.userId = undefined
  visible.value = false
  emit('reset')
}
</script>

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
      <AgentSearchPicker ref="agentPickerRef" v-model="formData.agentId" label="Agent" />
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          标题
        </view>
        <wd-input v-model="formData.title" placeholder="请输入标题" clearable />
      </view>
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
