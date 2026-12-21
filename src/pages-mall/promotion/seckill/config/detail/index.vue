<!-- 秒杀时段详情页 -->
<script lang="ts" setup>
import type { SeckillConfigRespVO } from '@/api/mall/promotion/seckill'

import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteSeckillConfig, getSeckillConfig, updateSeckillConfigStatus } from '@/api/mall/promotion/seckill'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<Partial<SeckillConfigRespVO>>({})
const deleting = ref(false)
const submitting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/seckill/config/index')
}

/** 加载秒杀时段详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getSeckillConfig(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑秒杀时段 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-mall/promotion/seckill/config/form/index?id=${id}` })
}

/** 切换状态 */
async function handleToggle() {
  const status = detailData.value.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  try {
    await dialog.confirm({ title: '提示', msg: '确定要切换该秒杀时段状态吗？' })
  } catch {
    return
  }
  submitting.value = true
  try {
    await updateSeckillConfigStatus({ id: props.id, status })
    toast.success('切换成功')
    uni.$emit('mall:promotion-seckill-config:reload')
    await getDetail()
  } finally {
    submitting.value = false
  }
}

/** 删除秒杀时段 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该秒杀时段吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteSeckillConfig(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-seckill-config:reload')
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
      title="秒杀时段详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <wd-cell-group border>
      <wd-cell title="时段名称" :value="detailData.name" />
      <wd-cell title="开始时间" :value="detailData.startTime" />
      <wd-cell title="结束时间" :value="detailData.endTime" />
      <wd-cell title="轮播图">
        <view v-if="detailData.sliderPicUrls?.length" class="flex flex-wrap gap-12rpx">
          <wd-img
            v-for="(pic, index) in detailData.sliderPicUrls"
            :key="index"
            :src="pic"
            width="112rpx"
            height="112rpx"
            radius="8rpx"
            mode="aspectFill"
            enable-preview
          />
        </view>
      </wd-cell>
      <wd-cell title="开启状态">
        <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
      </wd-cell>
      <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime)" />
    </wd-cell-group>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['promotion:seckill-config:update', 'promotion:seckill-config:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['promotion:seckill-config:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:seckill-config:update'])" class="flex-1" type="info" :loading="submitting" @click="handleToggle">
          {{ detailData.status === CommonStatusEnum.ENABLE ? '禁用' : '启用' }}
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['promotion:seckill-config:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
