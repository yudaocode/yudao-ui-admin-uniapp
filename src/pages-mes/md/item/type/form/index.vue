<!-- 物料产品分类新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesMdItemTypeRespVO, MesMdItemTypeSaveReqVO } from '@/api/mes/md/item/type'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createItemType, getItemType, getSimpleItemTypeList, updateItemType } from '@/api/mes/md/item/type'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { buildStatusOptions } from '@/utils/format'
import { parseId } from '@/utils/id'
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
const title = computed(() => `${props.id ? '编辑' : '新增'}物料产品分类`)
const formLoading = ref(false)
const codeLoading = ref(false)
const formData = ref<Partial<MesMdItemTypeSaveReqVO>>({
  id: undefined,
  parentId: props.parentId ? parseId(props.parentId) as number : 0,
  code: '',
  name: '',
  itemOrProduct: 'ITEM',
  sort: 0,
  status: CommonStatusEnum.ENABLE,
  remark: '',
})
const formSchema = createFormSchema({
  parentId: [{ required: true, message: '上级分类不能为空' }],
  code: [{ required: true, message: '分类编码不能为空' }],
  name: [{ required: true, message: '分类名称不能为空' }],
  itemOrProduct: [{ required: true, message: '物料/产品标识不能为空' }],
  sort: [{ required: true, message: '显示排序不能为空' }],
  status: [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()
type ItemTypeTreeNode = Omit<MesMdItemTypeRespVO, 'children'> & {
  children?: ItemTypeTreeNode[]
  disabled?: boolean
}
const itemTypeList = ref<MesMdItemTypeRespVO[]>([])
const itemTypeTree = computed(() => {
  const tree = buildTreeNodes(handleTree(itemTypeList.value) as ItemTypeTreeNode[])
  return [{ id: 0, name: '顶级分类' }, ...tree]
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/md/item/type/index')
}

/** 构建分类树节点 */
function buildTreeNodes(nodes: ItemTypeTreeNode[], parentDisabled = false): ItemTypeTreeNode[] {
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

/** 加载物料产品分类详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    formData.value = await getItemType(id)
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 自动生成分类编码 */
async function handleGenerateCode() {
  if (codeLoading.value) {
    return
  }
  codeLoading.value = true
  try {
    formData.value.code = await generateAutoCode('MD_ITEM_TYPE_CODE')
    toast.success('生成成功')
  } finally {
    codeLoading.value = false
  }
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value?.id) {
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
      await updateItemType(formData.value as MesMdItemTypeSaveReqVO)
      toast.success('修改成功')
    } else {
      await createItemType(formData.value as MesMdItemTypeSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mes:md:item:type:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 选择上级分类 */
function handleParentChange(value?: number | string) {
  // 顶级编号 0 不是 parseId 的有效值，和清空一样直接保留
  const parentId = (value ? parseId(value) : value) as number | undefined
  const parent = itemTypeList.value.find(item => item.id === parentId)
  if (parent?.status === CommonStatusEnum.DISABLE) {
    toast.warning('该分类已停用，请重新选择')
    return
  }
  formData.value.parentId = parentId
}

/** 初始化 */
onMounted(async () => {
  itemTypeList.value = buildStatusOptions(await getSimpleItemTypeList())
  await getDetail()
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

    <!-- 表单 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <yd-tree-select
            :model-value="formData.parentId"
            :data="itemTypeTree"
            label="上级分类"
            prop="parentId"
            label-width="220rpx"
            placeholder="请选择上级分类"
            :props="{
              value: 'id',
              label: 'name',
              children: 'children',
              disabled: 'disabled',
            }"
            @update:model-value="handleParentChange"
          />
          <wd-form-item title="分类编码" title-width="220rpx" prop="code">
            <wd-input v-model="formData.code" placeholder="请输入分类编码或点击自动生成" clearable>
              <template #suffix>
                <wd-button
                  size="small" type="primary" variant="plain"
                  :loading="codeLoading"
                  @click="handleGenerateCode"
                >
                  自动生成
                </wd-button>
              </template>
            </wd-input>
          </wd-form-item>
          <wd-form-item title="分类名称" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入分类名称" clearable />
          </wd-form-item>
          <yd-form-picker
            v-model="formData.itemOrProduct"
            label="物料/产品标识"
            label-width="220rpx"
            prop="itemOrProduct"
            :dict-type="DICT_TYPE.MES_MD_ITEM_OR_PRODUCT"
            dict-kind="str"
            placeholder="请选择物料/产品标识"
          />
          <wd-form-item title="显示排序" title-width="220rpx" prop="sort" center>
            <wd-input-number v-model="formData.sort" :min="0" :precision="0" />
          </wd-form-item>
          <yd-form-picker
            v-model="formData.status"
            label="状态"
            label-width="220rpx"
            prop="status"
            :dict-type="DICT_TYPE.COMMON_STATUS"
            placeholder="请选择状态"
          />
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea
              v-model="formData.remark"
              placeholder="请输入备注"
              :maxlength="200"
              show-word-limit
              clearable
            />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>

      <!-- 底部留白：避免内容被固定操作栏遮挡 -->
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
