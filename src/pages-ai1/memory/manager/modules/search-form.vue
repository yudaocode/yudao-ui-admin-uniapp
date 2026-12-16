<script lang="ts" setup>
import type { AiAgentMemoryPageReqVO } from '@/api/ai1/memory'

import { computed, reactive, ref } from 'vue'

import UserSearchPicker from '@/components/system-select/user-search-picker.vue'
import AgentSearchPicker from '@/pages-ai1/agent/components/agent-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const emit = defineEmits<{
  search: [data: AiAgentMemoryPageReqVO]
  reset: []
}>()

const visible = ref(false)
const agentPickerRef = ref<InstanceType<typeof AgentSearchPicker>>()
const userPickerRef = ref<InstanceType<typeof UserSearchPicker>>()
const formData = reactive({
  agentId: undefined as number | undefined,
  userId: undefined as number | undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.agentId) {
    conditions.push(`Agent:${agentPickerRef.value?.format(formData.agentId) || formData.agentId}`)
  }
  if (formData.userId) {
    conditions.push(`用户:${userPickerRef.value?.format(formData.userId) || formData.userId}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索长期记忆'
})

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    agentId: formData.agentId,
    userId: formData.userId,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.agentId = undefined
  formData.userId = undefined
  visible.value = false
  emit('reset')
}
</script>

<template>
  <!-- 搜索框入口 -->
  <view @click="visible = true">
    <wd-search :placeholder="placeholder" hide-cancel disabled />
  </view>

  <!-- 搜索弹窗 -->
  <wd-popup
    v-model="visible"
    position="top"
    :custom-style="getTopPopupStyle()"
    :modal-style="getTopPopupModalStyle()"
    @close="visible = false"
  >
    <view class="yd-search-form-container">
      <AgentSearchPicker ref="agentPickerRef" v-model="formData.agentId" label="Agent" />
      <UserSearchPicker ref="userPickerRef" v-model="formData.userId" label="用户" placeholder="请选择用户" />
      <view class="yd-search-form-actions">
        <wd-button class="flex-1" variant="plain" @click="handleReset">
          重置
        </wd-button>
        <wd-button class="flex-1" type="primary" @click="handleSearch">
          搜索
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>
