<!-- 点检项目详情页 -->
<script lang="ts" setup>
import type { MesDvSubjectRespVO } from '@/api/mes/dv/subject'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'

import { deleteSubject, getSubject } from '@/api/mes/dv/subject'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{
  id?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<MesDvSubjectRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/dv/subject/index')
}

/** 加载点检项目详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getSubject(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑点检项目 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({
    url: `/pages-mes/dv/subject/form/index?id=${props.id}`,
  })
}

/** 删除点检项目 */
async function handleDelete() {
  if (!props.id || !detailData.value) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除「${detailData.value.name || detailData.value.code}」吗？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteSubject(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:dv:subject:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="MES 点检项目详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="项目编码" :value="detailData?.code || '-'" />
        <wd-cell title="项目名称" :value="detailData?.name || '-'" />
        <wd-cell title="项目类型">
          <dict-tag v-if="detailData?.type != null" :type="DICT_TYPE.MES_DV_SUBJECT_TYPE" :value="detailData.type" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="项目内容" :value="detailData?.content || '-'" />
        <wd-cell title="标准" :value="detailData?.standard || '-'" />
        <wd-cell title="状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
      </wd-cell-group>
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['mes:dv-subject:update']) || hasAccessByCodes(['mes:dv-subject:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['mes:dv-subject:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['mes:dv-subject:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
