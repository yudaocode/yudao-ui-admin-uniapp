<!-- 示例分类详情页 -->
<script lang="ts" setup>
import type { Demo02CategoryRespVO } from '@/api/infra/demo/demo02'

import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteDemo02Category, getDemo02Category, getDemo02CategoryList } from '@/api/infra/demo/demo02'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<Demo02CategoryRespVO>()
const categoryList = ref<Demo02CategoryRespVO[]>([]) // 全部分类，用于解析父级名称
const deleting = ref(false)
const parentName = computed(() => {
  if (!detailData.value?.parentId) {
    return '顶级分类'
  }
  return categoryList.value.find(item => item.id === detailData.value?.parentId)?.name
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/demo/demo02/index')
}

/** 加载示例分类详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    const [detail, list] = await Promise.all([
      getDemo02Category(id),
      getDemo02CategoryList(),
    ])
    detailData.value = detail
    categoryList.value = list
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑示例分类 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-infra/demo/demo02/form/index?id=${id}` })
}

/** 删除示例分类 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该示例分类吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteDemo02Category(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('infra:demo02-category:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="示例分类详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="名字" :value="detailData?.name" />
        <wd-cell title="父级" :value="parentName" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['infra:demo02-category:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['infra:demo02-category:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
