<!-- 设备类型新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesDvMachineryTypeRespVO, MesDvMachineryTypeSaveReqVO } from '@/api/mes/dv/machinery/type'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createMachineryType, getMachineryType, getSimpleMachineryTypeList, updateMachineryType } from '@/api/mes/dv/machinery/type'
import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { buildStatusOptions } from '@/utils/format'
import { handleTree } from '@/utils/tree'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ id?: number | string, parentId?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}设备类型`)
const formLoading = ref(false)
const codeLoading = ref(false)
type MachineryTypeTreeNode = Omit<MesDvMachineryTypeRespVO, 'children'> & {
  children?: MachineryTypeTreeNode[]
  disabled?: boolean
}
const formData = ref<Partial<MesDvMachineryTypeSaveReqVO>>({
  id: undefined,
  parentId: props.parentId ? parseId(props.parentId) as number : 0,
  code: '',
  name: '',
  sort: 0,
  status: CommonStatusEnum.ENABLE,
  remark: '',
})
const formSchema = createFormSchema({
  parentId: [{ required: true, message: '上级类型不能为空' }],
  code: [{ required: true, message: '类型编码不能为空' }],
  name: [{ required: true, message: '类型名称不能为空' }],
  sort: [{ required: true, message: '显示排序不能为空' }],
  status: [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()
const machineryTypeList = ref<MesDvMachineryTypeRespVO[]>([])
const machineryTypeTree = computed(() => {
  const tree = buildTreeNodes(handleTree(machineryTypeList.value) as MachineryTypeTreeNode[])
  return [{ id: 0, name: '顶级类型' }, ...tree]
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/dv/machinery/type/index')
}

/** 构建类型树节点 */
function buildTreeNodes(nodes: MachineryTypeTreeNode[], parentDisabled = false): MachineryTypeTreeNode[] {
  return nodes.map((node) => {
    const excluded = parentDisabled || (!!props.id && node.id === parseId(props.id))
    const children = node.children ? buildTreeNodes(node.children, excluded) : undefined
    return {
      ...node,
      // 停用节点含可选下级时允许展开，选中时再拦截
      disabled: excluded || (node.disabled && !children?.some(child => !child.disabled)),
      children,
    }
  })
}

/** 加载设备类型详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getMachineryType(id)
    formData.value = {
      id: data.id,
      parentId: data.parentId,
      code: data.code,
      name: data.name,
      sort: data.sort,
      status: data.status,
      remark: data.remark || '',
    }
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 生成设备类型编码 */
async function handleGenerateCode() {
  if (codeLoading.value) {
    return
  }
  codeLoading.value = true
  try {
    formData.value.code = await generateAutoCode('DV_MACHINERY_TYPE_CODE')
    toast.success('生成成功')
  } finally {
    codeLoading.value = false
  }
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateMachineryType(formData.value as MesDvMachineryTypeSaveReqVO)
      toast.success('修改成功')
    } else {
      await createMachineryType(formData.value as MesDvMachineryTypeSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mes:dv:machinery-type:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 选择上级类型 */
function handleParentChange(value?: number | string) {
  // 顶级编号 0 不是 parseId 的有效值，和清空一样直接保留
  const parentId = (value ? parseId(value) : value) as number | undefined
  const parent = machineryTypeList.value.find(item => item.id === parentId)
  if (parent?.status === CommonStatusEnum.DISABLE) {
    toast.warning('该类型已停用，请重新选择')
    return
  }
  formData.value.parentId = parentId
}

/** 初始化 */
onMounted(async () => {
  machineryTypeList.value = buildStatusOptions(await getSimpleMachineryTypeList())
  await getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar :title="title" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 表单 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <yd-tree-select
            :model-value="formData.parentId"
            :data="machineryTypeTree"
            label="上级类型"
            prop="parentId"
            label-width="220rpx"
            placeholder="请选择上级类型"
            :props="{
              value: 'id',
              label: 'name',
              children: 'children',
              disabled: 'disabled',
            }"
            @update:model-value="handleParentChange"
          />
          <wd-form-item title="类型编码" title-width="220rpx" prop="code">
            <wd-input v-model="formData.code" placeholder="请输入或点击生成" clearable>
              <template #suffix>
                <wd-button size="small" type="primary" variant="plain" :loading="codeLoading" @click="handleGenerateCode">
                  生成
                </wd-button>
              </template>
            </wd-input>
          </wd-form-item>
          <wd-form-item title="类型名称" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入类型名称" clearable />
          </wd-form-item>
          <wd-form-item title="显示排序" title-width="220rpx" prop="sort" center>
            <wd-input-number v-model="formData.sort" :min="0" :precision="0" />
          </wd-form-item>
          <yd-form-picker v-model="formData.status" label="状态" label-width="220rpx" prop="status" :dict-type="DICT_TYPE.COMMON_STATUS" placeholder="请选择状态" />
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="200" show-word-limit clearable />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
          保存
        </wd-button>
      </view>
    </view>
  </view>
</template>
