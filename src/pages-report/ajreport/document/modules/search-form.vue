<script lang="ts" setup>
import type { AjReportPageReqVO } from '@/api/report/ajreport/report'
import { computed, reactive, ref } from 'vue'
import { getStrDictOptions } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { AJ_DOCUMENT_TYPES } from '@/pages-report/ajreport/utils'

const emit = defineEmits<{
  search: [data: AjReportPageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive({
  type: undefined as string | undefined,
  name: undefined as string | undefined,
  code: undefined as string | undefined,
  author: undefined as string | undefined,
}) // 搜索表单数据：弹窗内的草稿
const appliedData = ref({ ...formData }) // 已生效的筛选：搜索或重置后才更新
const typeColumns = computed(() => getStrDictOptions(DICT_TYPE.REPORT_AJ_REPORT_TYPE)
  .filter(dict => AJ_DOCUMENT_TYPES.includes(dict.value))
  .map(dict => ({ label: dict.label, value: dict.value }))) // 类型筛选：字典里还有大屏、打印，只列数据报表

const placeholder = computed(() => {
  const { type, name, code, author } = appliedData.value
  const conditions: string[] = []
  if (type) {
    conditions.push(`类型:${typeColumns.value.find(item => item.value === type)?.label || type}`)
  }
  if (name) {
    conditions.push(`名称:${name}`)
  }
  if (code) {
    conditions.push(`编码:${code}`)
  }
  if (author) {
    conditions.push(`制作人:${author}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索数据报表'
}) // 按已生效的筛选展示，未提交的草稿不展示

/** 关闭弹窗：未提交的草稿恢复为已生效的筛选 */
function handleClose() {
  visible.value = false
  Object.assign(formData, appliedData.value)
}

/** 搜索按钮操作 */
function handleSearch() {
  appliedData.value = { ...formData }
  visible.value = false
  emit('search', {
    type: formData.type,
    name: formData.name || undefined,
    code: formData.code || undefined,
    author: formData.author || undefined,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.type = undefined
  formData.name = undefined
  formData.code = undefined
  formData.author = undefined
  appliedData.value = { ...formData }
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
    @close="handleClose"
  >
    <view class="yd-search-form-container">
      <yd-search-picker
        v-model="formData.type"
        label="报表类型"
        :columns="typeColumns"
        all-option
      />
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          名称
        </view>
        <wd-input
          v-model="formData.name"
          placeholder="请输入名称"
          clearable
        />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          编码
        </view>
        <wd-input
          v-model="formData.code"
          placeholder="请输入编码"
          clearable
        />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          制作人
        </view>
        <wd-input
          v-model="formData.author"
          placeholder="请输入制作人"
          clearable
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
