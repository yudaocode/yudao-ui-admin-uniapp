<!-- 工具详情页 -->
<script lang="ts" setup>
import type { Tool } from '@/api/ai1/model/tool'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteTool, getTool } from '@/api/ai1/model/tool'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<Tool>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/model/tool/index')
}

/** 加载工具详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getTool(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑工具 */
function handleEdit() {
  uni.navigateTo({
    url: `/pages-ai1/model/tool/form/index?id=${props.id}`,
  })
}

/** 删除工具 */
async function handleDelete() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除工具【${detailData.value?.name || '-'}】吗？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteTool(props.id)
    toast.success('删除成功')
    uni.$emit('ai1:tool:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:tool:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:tool:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="工具详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="工具名称" :value="detailData?.name || '-'" />
        <wd-cell title="工具描述" :value="detailData?.description || '-'" />
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['ai1:tool:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['ai1:tool:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
