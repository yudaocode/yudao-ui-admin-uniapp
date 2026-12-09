<!-- 示例分类新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { Demo02CategoryRespVO, Demo02CategorySaveReqVO } from '@/api/infra/demo/demo02'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { createDemo02Category, getDemo02Category, getDemo02CategoryList, updateDemo02Category } from '@/api/infra/demo/demo02'
import { delay, navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'
import { handleTree } from '@/utils/tree'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: string
  parentId?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}示例分类`)
const formData = ref<Partial<Demo02CategorySaveReqVO>>({
  id: undefined,
  name: '',
  parentId: props.parentId === undefined ? 0 : parseId(props.parentId), // 顶层新增沿用默认的顶级分类
}) // 表单数据
const formLoading = ref(false) // 表单加载或提交中
const categoryList = ref<Demo02CategoryRespVO[]>([]) // 全部分类，用于构造父级选项
const parentOptions = computed(() => { // 父级选项：顶级加树形缩进，编辑时排除自身
  const options: Array<{ id: number, name: string }> = [{ id: 0, name: '顶级分类' }]
  const tree = handleTree(categoryList.value.filter(item => item.id !== formData.value.id))
  const walk = (nodes: Demo02CategoryRespVO[], depth: number) => {
    for (const node of nodes) {
      options.push({ id: node.id, name: `${'　'.repeat(depth)}${node.name}` })
      if (node.children?.length) {
        walk(node.children, depth + 1)
      }
    }
  }
  walk(tree, 0)
  return options
})
const formSchema = createFormSchema({
  name: [{ required: true, message: '名字不能为空' }],
  parentId: [{ required: true, message: '父级编号不能为空' }],
})
const formRef = ref<FormInstance>() // 表单组件引用

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/demo/demo02/index')
}

/** 加载示例分类列表，用于父级选项 */
async function getCategoryList() {
  categoryList.value = await getDemo02CategoryList()
}

/** 加载示例分类详情 */
async function getDetail() {
  if (props.id === undefined) return
  const id = parseId(props.id)
  if (!id) return handleBack()
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getDemo02Category(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as Demo02CategorySaveReqVO
    if (data.id) {
      await updateDemo02Category(data)
      toast.success('修改成功')
    } else {
      await createDemo02Category(data)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('infra:demo02-category:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getCategoryList()
  getDetail()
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
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="名字" title-width="200rpx" prop="name">
            <wd-input v-model="formData.name" clearable placeholder="请输入名字" />
          </wd-form-item>
          <yd-form-picker
            v-model="formData.parentId"
            label="父级编号" prop="parentId"
            :columns="parentOptions"
            label-key="name"
            value-key="id"
          />
        </wd-cell-group>
      </wd-form>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button
        type="primary"
        block
        :loading="formLoading"
        @click="handleSubmit"
      >
        保存
      </wd-button>
    </view>
  </view>
</template>
