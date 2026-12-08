<template>
  <wd-popup v-model="visible" position="bottom" custom-style="border-radius: 24rpx 24rpx 0 0;" @close="handleClose">
    <view class="p-32rpx">
      <view class="mb-24rpx flex items-center justify-between">
        <text class="text-32rpx text-[#333] font-semibold">复制打印模板</text>
        <wd-icon name="close" size="20px" @click="handleClose" />
      </view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell title="源编码" title-width="160rpx" :value="source?.code || '-'" />
        <wd-form-item title="新名称" title-width="160rpx" prop="name">
          <wd-input v-model="formData.name" clearable placeholder="请输入名称" />
        </wd-form-item>
        <wd-form-item title="新编码" title-width="160rpx" prop="code">
          <wd-input v-model="formData.code" clearable placeholder="请输入编码" />
        </wd-form-item>
      </wd-form>
      <view class="mt-16rpx text-24rpx text-[#999]">
        复制版式内容，使用新编码、新名称
      </view>
      <view class="mt-32rpx">
        <wd-button type="primary" block :loading="loading" @click="handleConfirm">
          确定
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AjReportRespVO } from '@/api/report/ajreport/report'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref, watch } from 'vue'
import { copyPrint } from '@/api/report/ajreport/print'
import { createFormSchema } from '@/utils/wot'
import { AJ_PRINT_CODE_PATTERN } from '../../utils/constants'

const props = defineProps<{
  modelValue: boolean
  source?: AjReportRespVO // 源模板：只用编号、编码、名称
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'success': []
}>()

const toast = useToast()
const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
}) // 弹窗显示状态
const loading = ref(false) // 提交状态
const formData = ref({ name: '', code: '' }) // 表单数据
const formSchema = createFormSchema({
  name: [{ required: true, message: '请输入名称' }, { max: 100, message: '不超过 100 个字符' }],
  code: [
    { required: true, message: '请输入编码' },
    { max: 50, message: '不超过 50 个字符' },
    { pattern: AJ_PRINT_CODE_PATTERN, message: '编码只能包含字母、数字、下划线、点、短横线' },
  ],
})
const formRef = ref<FormInstance>() // 表单组件引用

/** 打开时按源生成默认值：新名称加「（副本）」，新编码为「原编码_copy」，超长时按校验提示，不截断 */
watch(
  () => props.modelValue,
  (val) => {
    if (val && props.source) {
      formData.value = {
        name: `${props.source.name}（副本）`,
        code: `${props.source.code}_copy`,
      }
    }
  },
)

/** 关闭弹窗 */
function handleClose() {
  visible.value = false
}

/** 提交复制 */
async function handleConfirm() {
  const { valid } = await formRef.value.validate()
  if (!valid || !props.source?.id) {
    return
  }
  loading.value = true
  try {
    await copyPrint({ id: props.source.id, ...formData.value })
    toast.success('复制成功')
    handleClose()
    emit('success')
  } finally {
    loading.value = false
  }
}
</script>
