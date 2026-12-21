<!-- 公众号粉丝详情页 -->
<script lang="ts" setup>
import type { MpTagSimpleRespVO } from '@/api/mp/tag'
import type { MpUserRespVO } from '@/api/mp/user'

import { onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleTagList } from '@/api/mp/tag'
import { getUser } from '@/api/mp/user'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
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
const detailData = ref<MpUserRespVO>()
const tagList = ref<MpTagSimpleRespVO[]>([])

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mp/user/index')
}

/** 获取标签名称 */
function getTagName(tagId: number) {
  const tag = tagList.value.find(item => item.tagId === tagId)
  return tag?.name || tagId
}

/** 加载公众号粉丝详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getUser(props.id)
  } catch {
    detailData.value = undefined
  } finally {
    toast.close()
  }
  if (detailData.value?.accountId) {
    await loadTagList(detailData.value.accountId)
  }
}

/** 加载粉丝所属公众号的标签列表 */
async function loadTagList(accountId: number) {
  try {
    tagList.value = await getSimpleTagList(accountId)
  } catch {
    // 标签只是辅助展示，失败时保留编号
    tagList.value = []
  }
}

/** 编辑公众号粉丝 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-mp/user/form/index?id=${id}` })
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="公众号粉丝详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="头像">
          <wd-img v-if="detailData?.headImageUrl" :src="detailData.headImageUrl" width="96rpx" height="96rpx" mode="aspectFill" round enable-preview />
        </wd-cell>
        <wd-cell title="昵称" :value="detailData?.nickname" />
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="用户标识">
          <view class="break-all text-right text-26rpx text-[#666]">
            {{ detailData?.openid }}
          </view>
        </wd-cell>
        <wd-cell title="标签">
          <view class="flex flex-wrap justify-end gap-8rpx">
            <wd-tag v-for="tagId in detailData?.tagIds || []" :key="tagId" plain>
              {{ getTagName(tagId) }}
            </wd-tag>
          </view>
        </wd-cell>
        <wd-cell title="订阅状态" :value="detailData?.subscribeStatus === 0 ? '已订阅' : '未订阅'" />
        <wd-cell title="订阅时间" :value="formatDateTime(detailData?.subscribeTime)" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <wd-button
        v-if="hasAccessByCodes(['mp:user:update'])"
        type="warning"
        block
        @click="handleEdit"
      >
        编辑
      </wd-button>
    </view>
  </view>
</template>
