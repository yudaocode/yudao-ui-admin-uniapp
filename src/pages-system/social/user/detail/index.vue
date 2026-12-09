<!-- 三方用户详情页 -->
<script lang="ts" setup>
import type { SocialUserRespVO } from '@/api/system/social/user'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getSocialUser } from '@/api/system/social/user'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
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

const toast = useToast()
const detailData = ref<SocialUserRespVO>() // 详情数据

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/social/index')
}

/** 加载三方用户详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getSocialUser(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 复制文本并提示 */
function handleCopyText(text?: string, title?: string) {
  if (!text || text === '-') {
    return
  }
  uni.setClipboardData({
    data: text,
    success: () => {
      uni.hideToast()
      toast.success(`${title || '内容'}已复制`)
    },
  })
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="三方用户详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="三方平台">
          <dict-tag :type="DICT_TYPE.SYSTEM_SOCIAL_TYPE" :value="detailData?.type" />
        </wd-cell>
        <wd-cell title="用户昵称" :value="detailData?.nickname" />
        <wd-cell v-if="detailData?.avatar" title="用户头像">
          <wd-img :src="detailData.avatar" width="120rpx" height="120rpx" mode="aspectFill" round enable-preview />
        </wd-cell>
        <wd-cell title="社交 openid" is-link @click="handleCopyText(detailData?.openid, '社交 openid')">
          <view class="max-w-400rpx truncate text-right">
            {{ detailData?.openid }}
          </view>
        </wd-cell>
        <wd-cell title="社交 token" is-link @click="handleCopyText(detailData?.token, '社交 token')">
          <view class="max-w-400rpx truncate text-right">
            {{ detailData?.token }}
          </view>
        </wd-cell>
        <wd-cell title="原始 Token 数据" is-link @click="handleCopyText(detailData?.rawTokenInfo, '原始 Token 数据')">
          <view class="max-w-400rpx truncate text-right">
            {{ detailData?.rawTokenInfo }}
          </view>
        </wd-cell>
        <wd-cell title="原始 User 数据" is-link @click="handleCopyText(detailData?.rawUserInfo, '原始 User 数据')">
          <view class="max-w-400rpx truncate text-right">
            {{ detailData?.rawUserInfo }}
          </view>
        </wd-cell>
        <wd-cell title="最后一次的认证 code" :value="detailData?.code" />
        <wd-cell title="最后一次的认证 state" :value="detailData?.state" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
        <wd-cell title="更新时间" :value="formatDateTime(detailData?.updateTime)" />
      </wd-cell-group>
    </view>
  </view>
</template>
