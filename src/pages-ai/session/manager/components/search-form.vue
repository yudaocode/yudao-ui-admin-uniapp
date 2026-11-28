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
      <yd-search-picker
        v-model="formData.agentId"
        label="Agent"
        :columns="agentList"
        label-key="name"
        value-key="id"
        filterable
        all-option
      />
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          标题
        </view>
        <wd-input v-model="formData.title" placeholder="请输入标题" clearable />
      </view>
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

<script lang="ts" setup>
import type { Agent } from '@/api/ai/agent'
import { computed, onMounted, reactive, ref } from 'vue'
import { getAgentAdminSimpleList } from '@/api/ai/agent'
import UserSearchPicker from '@/components/system-select/user-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'

const props = defineProps<{
  agentId?: number // 预选的 Agent 编号：从 Agent 管理跳转时带入
}>()

const emit = defineEmits<{
  search: [data: Record<string, any>]
  reset: []
}>()

const visible = ref(false) // 搜索弹窗显示状态
const userPickerRef = ref<any>() // 用户选择器引用
const agentList = ref<Pick<Agent, 'id' | 'name' | 'avatar'>[]>([]) // Agent 精简列表
const formData = reactive({
  agentId: props.agentId as number | undefined,
  title: undefined as string | undefined,
  userId: undefined as number | undefined,
}) // 搜索表单数据

const placeholder = computed(() => { // 搜索条件 placeholder 拼接
  const conditions: string[] = []
  if (formData.agentId) {
    conditions.push(`Agent:${agentList.value.find(item => item.id === formData.agentId)?.name || formData.agentId}`)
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
  visible.value = false
  emit('search', {
    agentId: formData.agentId,
    title: formData.title || undefined,
    userId: formData.userId,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.agentId = undefined
  formData.title = undefined
  formData.userId = undefined
  visible.value = false
  emit('reset')
}

/** 初始化 */
onMounted(async () => {
  agentList.value = await getAgentAdminSimpleList()
})
</script>
