<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="套红模板详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="模板名称" :value="detailData?.name || '-'" />
        <wd-cell title="红头名称" :value="detailData?.authorityName || '-'" />
        <wd-cell title="红头字号" :value="detailData?.fontSize != null ? String(detailData.fontSize) : '-'" />
        <wd-cell title="发文字号前缀" :value="detailData?.noPrefix || '-'" />
        <wd-cell title="分隔线类型">
          <dict-tag v-if="detailData" :type="DICT_TYPE.OA_OFFICIAL_DOC_SEPARATOR_TYPE" :value="detailData.separatorType" />
        </wd-cell>
        <wd-cell title="状态">
          <text v-if="detailData" class="text-28rpx" :class="detailData.status === 0 ? 'text-[#07c160]' : 'text-[#ee0a24]'">
            {{ detailData.status === 0 ? '正常' : '停用' }}
          </text>
        </wd-cell>
        <wd-cell title="显示顺序" :value="detailData?.sort != null ? String(detailData.sort) : '-'" />
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>

      <!-- 印章图片 -->
      <view v-if="detailData?.sealPicUrl" class="mt-20rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
          印章图片
        </view>
        <wd-img :src="detailData.sealPicUrl" width="200rpx" height="200rpx" radius="12rpx" mode="aspectFill" enable-preview />
      </view>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['oa:officialdoc-template:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['oa:officialdoc-template:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { OfficialDocTemplate } from '@/api/oa/officialdoc/template'
import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { deleteOfficialDocTemplate, getOfficialDocTemplate } from '@/api/oa/officialdoc/template'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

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
const dialog = useDialog()
const toast = useToast()
const detailData = ref<OfficialDocTemplate>() // 详情数据
const deleting = ref(false) // 删除状态

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-oa/officialdoc/template/index')
}

/** 加载模板详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getOfficialDocTemplate(props.id as unknown as number)
  } finally {
    toast.close()
  }
}

/** 编辑模板 */
function handleEdit() {
  uni.navigateTo({
    url: `/pages-oa/officialdoc/template/form/index?id=${props.id}`,
  })
}

/** 删除模板 */
async function handleDelete() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该套红模板吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteOfficialDocTemplate(props.id as unknown as number)
    toast.success('删除成功')
    uni.$emit('oa:officialdoc-template:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('oa:officialdoc-template:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('oa:officialdoc-template:reload', getDetail)
})
</script>
