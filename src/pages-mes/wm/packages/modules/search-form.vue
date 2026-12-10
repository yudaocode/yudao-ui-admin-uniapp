<script lang="ts" setup>
import type { MesWmPackagePageReqVO } from '@/api/mes/wm/packages'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { computed, reactive, ref } from 'vue'

import UserSearchPicker from '@/components/system-select/user-search-picker.vue'
import ClientSearchPicker from '@/pages-mes/md/client/components/client-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const emit = defineEmits<{
  search: [data: MesWmPackagePageReqVO]
  reset: []
}>()

const visible = ref(false)
const clientSearchPickerRef = ref<InstanceType<typeof ClientSearchPicker>>()
const inspectorPickerRef = ref<InstanceType<typeof UserSearchPicker>>()
const statusSearchPickerRef = ref<YdSearchPickerExpose>()
const formData = reactive<MesWmPackagePageReqVO>({
  code: '',
  salesOrderCode: '',
  clientId: undefined,
  inspectorUserId: undefined,
  status: undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.code) {
    conditions.push(`编号:${formData.code}`)
  }
  if (formData.salesOrderCode) {
    conditions.push(`销售订单:${formData.salesOrderCode}`)
  }
  if (formData.clientId != null) {
    conditions.push(`客户:${clientSearchPickerRef.value?.format(formData.clientId) || formData.clientId}`)
  }
  const inspectorName = inspectorPickerRef.value?.format(formData.inspectorUserId)
  if (inspectorName) {
    conditions.push(`检查员:${inspectorName}`)
  }
  if (formData.status !== undefined) {
    conditions.push(`状态:${statusSearchPickerRef.value?.format(formData.status) || formData.status}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索装箱单'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    code: formData.code || undefined,
    salesOrderCode: formData.salesOrderCode || undefined,
    clientId: formData.clientId,
    inspectorUserId: formData.inspectorUserId,
    status: formData.status,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.code = ''
  formData.salesOrderCode = ''
  formData.clientId = undefined
  formData.inspectorUserId = undefined
  formData.status = undefined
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
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          装箱单编号
        </view>
        <wd-input v-model="formData.code" placeholder="请输入装箱单编号" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          销售订单编号
        </view>
        <wd-input v-model="formData.salesOrderCode" placeholder="请输入销售订单编号" clearable />
      </view>
      <ClientSearchPicker ref="clientSearchPickerRef" v-model="formData.clientId" label="客户" placeholder="请选择客户" />
      <UserSearchPicker ref="inspectorPickerRef" v-model="formData.inspectorUserId" label="检查员" placeholder="请选择检查员" />
      <yd-search-picker
        ref="statusSearchPickerRef"
        v-model="formData.status"
        label="单据状态"
        :dict-type="DICT_TYPE.MES_WM_PACKAGE_STATUS"
        all-option
      />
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
