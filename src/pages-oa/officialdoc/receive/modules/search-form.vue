<script lang="ts" setup>
import type { OaOfficialDocReceivePageReqVO } from '@/api/oa/officialdoc/receive'

import { reactive, ref } from 'vue'

import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { getIntDictOptions } from '@/hooks/useDict'
import { BpmProcessInstanceStatus, DICT_TYPE } from '@/utils/constants'

const emit = defineEmits<{
  search: [data: OaOfficialDocReceivePageReqVO]
  reset: []
}>()

const statusOptions = [
  { label: '未提交', value: BpmProcessInstanceStatus.NOT_START },
  ...getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS).filter(item => item.value !== BpmProcessInstanceStatus.NOT_START),
] // 审批状态选项：补「未提交」承接草稿（status=-1），字典仅含审批中及以后
const visible = ref(false) // 搜索弹窗显示状态
const formData = reactive({
  title: undefined as string | undefined,
  documentNo: undefined as string | undefined,
  status: undefined as number | undefined,
}) // 搜索表单数据

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    title: formData.title || undefined,
    documentNo: formData.documentNo || undefined,
    status: formData.status,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.title = undefined
  formData.documentNo = undefined
  formData.status = undefined
  visible.value = false
  emit('reset')
}
</script>

<template>
  <!-- 搜索框入口 -->
  <view @click="visible = true">
    <wd-search placeholder="搜索公文收文" hide-cancel disabled />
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
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          公文标题
        </view>
        <wd-input
          v-model="formData.title"
          placeholder="请输入公文标题"
          clearable
        />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          来文字号
        </view>
        <wd-input
          v-model="formData.documentNo"
          placeholder="请输入来文字号"
          clearable
        />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          审批状态
        </view>
        <yd-search-picker
          v-model="formData.status"
          :columns="statusOptions"
          all-option
          all-label="全部状态"
          placeholder="请选择审批状态"
        />
      </view>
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
