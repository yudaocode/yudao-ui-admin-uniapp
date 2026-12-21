<!-- 会员等级详情页 -->
<script lang="ts" setup>
import type { MemberLevelRespVO } from '@/api/member/level'

import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteLevel, getLevel } from '@/api/member/level'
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
const detailData = ref<MemberLevelRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-member/level/index')
}

/** 加载会员等级详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getLevel(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑会员等级 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-member/level/form/index?id=${id}`,
  })
}

/** 删除会员等级 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该会员等级吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteLevel(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('member:level:reload')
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
      title="会员等级详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="编号" :value="detailData?.id" />
        <wd-cell title="等级名称" :value="detailData?.name" />
        <wd-cell title="等级" :value="detailData?.level" />
        <wd-cell title="升级经验" :value="detailData?.experience" />
        <wd-cell title="享受折扣" :value="`${detailData?.discountPercent ?? 0}%`" />
        <wd-cell title="等级图标">
          <wd-img
            v-if="detailData?.icon"
            :src="detailData.icon"
            :width="48"
            :height="48"
            mode="aspectFill"
            round
          />
        </wd-cell>
        <wd-cell title="背景图">
          <wd-img
            v-if="detailData?.backgroundUrl"
            :src="detailData.backgroundUrl"
            :width="96"
            :height="60"
            mode="aspectFill"
          />
        </wd-cell>
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['member:level:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['member:level:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
