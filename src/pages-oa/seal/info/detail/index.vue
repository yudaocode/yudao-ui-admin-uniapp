<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="印章详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="印章名称" :value="detailData?.name || '-'" />
        <wd-cell title="印章编码" :value="detailData?.no || '-'" />
        <wd-cell title="印章类型">
          <dict-tag v-if="detailData" :type="DICT_TYPE.OA_SEAL_TYPE" :value="detailData.type" />
        </wd-cell>
        <wd-cell title="印章分类">
          <dict-tag v-if="detailData" :type="DICT_TYPE.OA_SEAL_CATEGORY" :value="detailData.category" />
        </wd-cell>
        <wd-cell title="印章状态">
          <dict-tag v-if="detailData" :type="DICT_TYPE.OA_SEAL_STATUS" :value="detailData.status" />
        </wd-cell>
        <wd-cell title="保管人" :value="detailData?.keeperName || '-'" />
        <wd-cell title="保管部门" :value="detailData?.keeperDeptName || '-'" />
        <wd-cell title="所属部门" :value="detailData?.deptName || '-'" />
        <wd-cell title="购买时间" :value="formatDate(detailData?.purchaseTime) || '-'" />
        <wd-cell title="启用时间" :value="formatDate(detailData?.enableTime) || '-'" />
        <wd-cell title="停用时间" :value="formatDate(detailData?.disableTime) || '-'" />
        <wd-cell title="显示顺序" :value="detailData?.sort != null ? String(detailData.sort) : '-'" />
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>

      <!-- 印章照片 -->
      <view v-if="detailData?.picUrl" class="mt-20rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
          印章照片
        </view>
        <wd-img :src="detailData.picUrl" width="200rpx" height="200rpx" radius="12rpx" mode="aspectFill" enable-preview />
      </view>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['oa:seal:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['oa:seal:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { Seal } from '@/api/oa/seal'
import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { deleteSeal, getSeal } from '@/api/oa/seal'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'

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
const detailData = ref<Seal>() // 详情数据
const deleting = ref(false) // 删除状态

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-oa/seal/info/index')
}

/** 加载印章详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getSeal(props.id as unknown as number)
  } finally {
    toast.close()
  }
}

/** 编辑印章 */
function handleEdit() {
  uni.navigateTo({
    url: `/pages-oa/seal/info/form/index?id=${props.id}`,
  })
}

/** 删除印章 */
async function handleDelete() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该印章吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteSeal(props.id as unknown as number)
    toast.success('删除成功')
    uni.$emit('oa:seal:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('oa:seal:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('oa:seal:reload', getDetail)
})
</script>
