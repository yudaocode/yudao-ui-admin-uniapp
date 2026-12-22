<!-- 打印模板新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AjPrintSaveReqVO } from '@/api/report/ajreport/print'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createPrint, getPrint, updatePrint } from '@/api/report/ajreport/print'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { AJ_PERMISSION } from '@/utils/constants'
import { createFormSchema } from '@/utils/wot'
import { AJ_DOMAIN_CONFIG, AJ_PRINT_CODE_PATTERN } from '@/pages-report/ajreport/utils'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const MM_TO_PT = 72 / 25.4

/** A4 空白版式：210 × 297 mm */
function createBlankContent() {
  const width = 210
  const height = 297
  return JSON.stringify({
    paper: { width, height },
    template: {
      panels: [{
        index: 0,
        name: 1,
        width,
        height,
        paperHeader: 0,
        paperFooter: Math.round(height * MM_TO_PT),
        paperNumberDisabled: height <= 150,
        printElements: [],
      }],
    },
  })
}

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const permission = computed(() => props.id ? AJ_PERMISSION.PRINT.update : AJ_PERMISSION.PRINT.create)
const title = computed(() => `${props.id ? '编辑' : '新增'}打印模板`)
const formLoading = ref(false)
const detailLoading = ref(false) // 详情加载中：加载完成前不提交，避免缺版本号
const formData = ref<AjPrintSaveReqVO>({ code: '', name: '', remark: '' })
const formSchema = createFormSchema({
  code: [
    { required: true, message: '模板编码不能为空' },
    { max: 50, message: '长度不能超过 50' },
    { pattern: AJ_PRINT_CODE_PATTERN, message: '只能包含字母、数字、下划线、点、短横线' },
  ],
  name: [{ required: true, message: '模板名称不能为空' }, { max: 100, message: '长度不能超过 100' }],
  remark: [{ max: 255, message: '长度不能超过 255' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-report/ajreport/print/index')
}

/** 加载详情：带回版本号 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  detailLoading.value = true
  try {
    const detail = await getPrint(id)
    if (!detail) {
      toast.show('打印模板不存在')
      return delay(handleBack)
    }
    formData.value = detail
  } catch (error) {
    handleBack()
    throw error
  } finally {
    detailLoading.value = false
  }
}

/** 提交表单：新增带空白版式；修改只提交基本信息和 version，版本冲突由后端拒绝 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    const { id, code, name, remark, version } = formData.value
    if (formData.value.id) {
      await updatePrint({ id, code, name, remark, version })
      toast.success('修改成功')
    } else {
      await createPrint({ code, name, remark, content: createBlankContent() })
      toast.success('新增成功')
    }
    uni.$emit(AJ_DOMAIN_CONFIG.print.reloadEvent)
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  if (hasAccessByCodes([permission.value])) {
    await getDetail()
  }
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

    <!-- 无权限 -->
    <view v-if="!hasAccessByCodes([permission])" class="flex flex-col items-center px-48rpx pt-200rpx text-center">
      <wd-icon name="lock" size="96rpx" color="#faad14" />
      <view class="mt-24rpx text-30rpx text-[#333]">
        暂无打印模板{{ props.id ? '修改' : '新增' }}权限
      </view>
    </view>

    <!-- 表单区域：只编辑基本信息，版式与数据集在管理后台的设计器里 -->
    <template v-else>
      <view>
        <wd-form ref="formRef" :model="formData" :schema="formSchema">
          <wd-cell-group border>
            <wd-form-item title="模板编码" title-width="180rpx" prop="code">
              <wd-input v-model="formData.code" :disabled="!!props.id" clearable placeholder="字母、数字、下划线、点、短横线" />
            </wd-form-item>
            <wd-form-item title="模板名称" title-width="180rpx" prop="name">
              <wd-input v-model="formData.name" clearable placeholder="请输入模板名称" />
            </wd-form-item>
            <wd-form-item title="备注" title-width="180rpx" prop="remark">
              <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="255" show-word-limit clearable />
            </wd-form-item>
          </wd-cell-group>
        </wd-form>
        <view class="px-32rpx py-16rpx text-24rpx text-[#999]">
          {{ props.id ? '版式、纸张和数据集请在电脑端管理后台的设计器中修改。' : '新增时生成 A4 空白版式，纸张、版式和数据集请在电脑端管理后台的设计器中编辑。' }}
        </view>
      </view>

      <!-- 底部保存按钮 -->
      <view class="yd-detail-footer">
        <wd-button type="primary" block :loading="formLoading" :disabled="detailLoading" @click="handleSubmit">
          保存
        </wd-button>
      </view>
    </template>
  </view>
</template>
