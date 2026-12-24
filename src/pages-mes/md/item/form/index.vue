<!-- 物料产品新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesMdItemRespVO, MesMdItemSaveReqVO } from '@/api/mes/md/item'
import type { MesMdItemTypeRespVO } from '@/api/mes/md/item/type'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createItem, getItem, updateItem } from '@/api/mes/md/item'
import { getSimpleItemTypeList } from '@/api/mes/md/item/type'
import UnitMeasureFormPicker from '@/pages-mes/md/unitmeasure/components/unit-measure-form-picker.vue'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { buildStatusOptions } from '@/utils/format'
import { handleTree } from '@/utils/tree'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}物料产品`)
type ItemFormData = Partial<MesMdItemSaveReqVO & Pick<MesMdItemRespVO, 'itemOrProduct' | 'status'>>
const formLoading = ref(false)
const codeLoading = ref(false)
const formData = ref<ItemFormData>({
  id: undefined,
  code: '',
  name: '',
  specification: '',
  unitMeasureId: undefined,
  itemTypeId: undefined,
  itemOrProduct: '',
  status: CommonStatusEnum.DISABLE,
  highValue: false,
  batchFlag: true,
  safeStockFlag: false,
  minStock: 0,
  maxStock: 0,
  remark: '',
})
const formSchema = createFormSchema({
  code: [{ required: true, message: '物料编码不能为空' }],
  name: [{ required: true, message: '物料名称不能为空' }],
  unitMeasureId: [{ required: true, message: '计量单位不能为空' }],
  itemTypeId: [{ required: true, message: '物料分类不能为空' }],
})
const formRef = ref<FormInstance>()
type ItemTypeTreeNode = MesMdItemTypeRespVO & {
  children?: ItemTypeTreeNode[]
  disabled?: boolean
}
const itemTypeTree = ref<ItemTypeTreeNode[]>([])
const itemTypeFlat = ref<MesMdItemTypeRespVO[]>([])

/** 进入 BOM 组成 */
function handleBom() {
  if (!props.id) {
    return
  }
  uni.navigateTo({ url: `/pages-mes/md/item/bom/index?itemId=${props.id}&mode=edit` })
}

/** 进入批次属性配置 */
function handleBatchConfig() {
  if (!props.id) {
    return
  }
  uni.navigateTo({ url: `/pages-mes/md/item/batch-config/index?itemId=${props.id}&mode=edit` })
}

/** 进入产品 SIP */
function handleSip() {
  if (!props.id) {
    return
  }
  uni.navigateTo({ url: `/pages-mes/md/item/sip/index?itemId=${props.id}&mode=edit` })
}

/** 进入产品 SOP */
function handleSop() {
  if (!props.id) {
    return
  }
  uni.navigateTo({ url: `/pages-mes/md/item/sop/index?itemId=${props.id}&mode=edit` })
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/md/item/index')
}

/** 构建分类树节点：只禁用停用的末级分类，父分类保持可展开 */
function buildTreeNodes(nodes: ItemTypeTreeNode[]): ItemTypeTreeNode[] {
  return nodes.map((node) => {
    if (!node.children?.length) {
      return node
    }
    return {
      ...node,
      disabled: false,
      children: buildTreeNodes(node.children),
    }
  })
}

/** 加载选项数据 */
async function loadOptions() {
  const types = await getSimpleItemTypeList()
  itemTypeFlat.value = types || []
  itemTypeTree.value = buildTreeNodes(handleTree(buildStatusOptions(types || [])) as ItemTypeTreeNode[])
}

/** 加载物料产品详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    formData.value = await getItem(id)
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 分类选择确认：从 selectedNode 同步 itemOrProduct */
function handleItemTypeConfirm(payload: { selectedNode?: Partial<MesMdItemTypeRespVO> }) {
  const node = payload?.selectedNode
  if (node?.itemOrProduct) {
    formData.value.itemOrProduct = node.itemOrProduct
  } else if (node) {
    const found = itemTypeFlat.value.find(t => t.id === node.id)
    formData.value.itemOrProduct = found?.itemOrProduct || ''
  }
}

/** 分类变更（清空时同步清空标识） */
function handleItemTypeChange(value: number | string | undefined) {
  if (value === undefined || value === null || value === '') {
    formData.value.itemOrProduct = ''
  }
}

/** 自动生成物料编码 */
async function handleGenerateCode() {
  if (codeLoading.value) {
    return
  }
  codeLoading.value = true
  try {
    formData.value.code = await generateAutoCode('MD_ITEM_CODE')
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
    const data: Partial<MesMdItemSaveReqVO> = {
      ...formData.value,
      unitMeasureId: formData.value.unitMeasureId!,
      itemTypeId: formData.value.itemTypeId!,
      minStock: formData.value.safeStockFlag ? formData.value.minStock : undefined,
      maxStock: formData.value.safeStockFlag ? formData.value.maxStock : undefined,
    }
    // 提交请求
    if (formData.value.id) {
      await updateItem(data as MesMdItemSaveReqVO)
      toast.success('修改成功')
      // 通知列表刷新并返回
      uni.$emit('mes:md:item:reload')
      delay(handleBack)
    } else {
      const id = await createItem(data as MesMdItemSaveReqVO)
      toast.success('新增成功')
      // 通知列表刷新并进入编辑页
      uni.$emit('mes:md:item:reload')
      delay(() => {
        uni.redirectTo({ url: `/pages-mes/md/item/form/index?id=${id}` })
      })
    }
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await loadOptions()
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
          <wd-form-item title="物料编码" title-width="220rpx" prop="code">
            <wd-input v-model="formData.code" placeholder="请输入物料编码或点击自动生成" clearable>
              <template #suffix>
                <wd-button size="small" type="primary" variant="plain" :loading="codeLoading" @click="handleGenerateCode">
                  生成
                </wd-button>
              </template>
            </wd-input>
          </wd-form-item>
          <wd-form-item title="物料名称" title-width="220rpx" prop="name">
            <wd-input v-model="formData.name" placeholder="请输入物料名称" clearable />
          </wd-form-item>
          <wd-form-item title="规格型号" title-width="220rpx" prop="specification">
            <wd-input v-model="formData.specification" placeholder="请输入规格型号" clearable />
          </wd-form-item>
          <UnitMeasureFormPicker
            v-model="formData.unitMeasureId"
            label="计量单位"
            label-width="220rpx"
            prop="unitMeasureId"
            placeholder="请选择计量单位"
          />
          <yd-tree-select
            v-model="formData.itemTypeId"
            :data="itemTypeTree"
            :check-strictly="false"
            label="物料分类"
            prop="itemTypeId"
            label-width="220rpx"
            placeholder="请选择物料分类"
            :props="{
              value: 'id',
              label: 'name',
              children: 'children',
            }"
            @confirm="handleItemTypeConfirm"
            @change="handleItemTypeChange"
          />
          <wd-cell title="物料/产品标识">
            <dict-tag v-if="formData.itemOrProduct" :type="DICT_TYPE.MES_MD_ITEM_OR_PRODUCT" :value="formData.itemOrProduct" />
          </wd-cell>
          <wd-cell title="状态">
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="formData.status" />
          </wd-cell>
          <wd-cell title="高值物料">
            <view class="flex justify-end">
              <wd-switch v-model="formData.highValue" />
            </view>
          </wd-cell>
          <wd-cell title="批次管理">
            <view class="flex justify-end">
              <wd-switch v-model="formData.batchFlag" />
            </view>
          </wd-cell>
          <wd-cell title="安全库存">
            <view class="flex justify-end">
              <wd-switch v-model="formData.safeStockFlag" />
            </view>
          </wd-cell>
          <wd-form-item v-if="formData.safeStockFlag" title="最低库存量" title-width="220rpx" prop="minStock" center>
            <wd-input-number v-model="formData.minStock" allow-null :min="0" :precision="2" />
          </wd-form-item>
          <wd-form-item v-if="formData.safeStockFlag" title="最高库存量" title-width="220rpx" prop="maxStock" center>
            <wd-input-number v-model="formData.maxStock" allow-null :min="0" :precision="2" />
          </wd-form-item>
          <wd-form-item title="备注" title-width="220rpx" prop="remark">
            <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="200" show-word-limit clearable />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>

      <!-- BOM 组成入口（编辑模式） -->
      <view v-if="props.id" class="px-24rpx pb-24rpx">
        <wd-cell-group border>
          <wd-cell title="BOM 组成" is-link @click="handleBom" />
          <wd-cell v-if="formData.batchFlag" title="批次属性" is-link @click="handleBatchConfig" />
          <wd-cell title="产品 SIP" is-link @click="handleSip" />
          <wd-cell title="产品 SOP" is-link @click="handleSop" />
        </wd-cell-group>
      </view>

      <!-- 底部留白：避免内容被固定操作栏遮挡 -->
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
