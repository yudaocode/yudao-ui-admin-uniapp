<!-- OAuth2 客户端详情页 -->
<script lang="ts" setup>
import type { OAuth2ClientRespVO } from '@/api/system/oauth2/client'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteOAuth2Client, getOAuth2Client } from '@/api/system/oauth2/client'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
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

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<OAuth2ClientRespVO>() // 详情数据
const deleting = ref(false) // 删除中

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/oauth2/index')
}

/** 加载 OAuth2 客户端详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getOAuth2Client(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑 OAuth2 客户端 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) return
  uni.navigateTo({
    url: `/pages-system/oauth2/client/form/index?id=${id}`,
  })
}

/** 删除 OAuth2 客户端 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该应用吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteOAuth2Client(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('system:oauth2-client:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  uni.$on('system:oauth2-client:reload', getDetail)
  await getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('system:oauth2-client:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="应用详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="客户端编号" :value="detailData?.clientId" />
        <wd-cell title="客户端密钥" :value="detailData?.secret" />
        <wd-cell title="应用名" :value="detailData?.name" />
        <wd-cell title="应用图标" center>
          <wd-img v-if="detailData?.logo" :src="detailData.logo" :width="48" :height="48" mode="aspectFill" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="应用描述" :value="detailData?.description" />
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="访问令牌有效期" :value="`${detailData?.accessTokenValiditySeconds} 秒`" />
        <wd-cell title="刷新令牌有效期" :value="`${detailData?.refreshTokenValiditySeconds} 秒`" />
        <wd-cell title="授权类型" :value="detailData?.authorizedGrantTypes?.join(', ')" />
        <wd-cell title="授权范围" :value="detailData?.scopes?.join(', ')" />
        <wd-cell title="可重定向 URI" :value="detailData?.redirectUris?.join(', ')" />
        <wd-cell title="自动授权范围" :value="detailData?.autoApproveScopes?.join(', ')" />
        <wd-cell title="权限" :value="detailData?.authorities?.join(', ')" />
        <wd-cell title="资源" :value="detailData?.resourceIds?.join(', ')" />
        <wd-cell title="附加信息" :value="detailData?.additionalInformation" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['system:oauth2-client:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['system:oauth2-client:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
