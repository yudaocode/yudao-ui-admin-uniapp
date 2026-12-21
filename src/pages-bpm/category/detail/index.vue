<!-- 流程分类详情页 -->
<script lang="ts" setup>
import type { BpmCategoryRespVO } from '@/api/bpm/category'

import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteCategory, getCategory } from '@/api/bpm/category'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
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

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<BpmCategoryRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-bpm/category/index')
}

/** 加载流程分类详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getCategory(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑流程分类 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-bpm/category/form/index?id=${id}`,
  })
}

/** 删除流程分类 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该流程分类吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteCategory(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('bpm:category:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="流程分类详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="分类编号" :value="detailData?.id" />
        <wd-cell title="分类名" :value="detailData?.name" />
        <wd-cell title="分类标志" :value="detailData?.code" />
        <wd-cell title="分类描述" :value="detailData?.description" />
        <wd-cell title="分类状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="分类排序" :value="detailData?.sort" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['bpm:category:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['bpm:category:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
