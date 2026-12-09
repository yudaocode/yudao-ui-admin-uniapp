<!-- 站内信详情页 -->
<script lang="ts" setup>
import type { NotifyMessageRespVO } from '@/api/system/notify/message'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getNotifyMessage } from '@/api/system/notify/message'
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
const detailData = ref<NotifyMessageRespVO>() // 详情数据

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/notify/index')
}

/** 加载站内信详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getNotifyMessage(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 格式化模版参数 */
function formatTemplateParams(params: any) {
  if (!params) {
    return '-'
  }
  try {
    return typeof params === 'string' ? params : JSON.stringify(params)
  } catch {
    return '-'
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="站内信详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="编号" :value="detailData?.id" />
        <wd-cell title="用户类型">
          <dict-tag :type="DICT_TYPE.USER_TYPE" :value="detailData?.userType" />
        </wd-cell>
        <wd-cell title="用户编号" :value="detailData?.userId" />
        <wd-cell title="模版编号" :value="detailData?.templateId" />
        <wd-cell title="模板编码" :value="detailData?.templateCode" />
        <wd-cell title="发送人名称" :value="detailData?.templateNickname" />
        <wd-cell title="模版内容" :value="detailData?.templateContent" />
        <wd-cell title="模版参数" :value="formatTemplateParams(detailData?.templateParams)" />
        <wd-cell title="模版类型">
          <dict-tag :type="DICT_TYPE.SYSTEM_NOTIFY_TEMPLATE_TYPE" :value="detailData?.templateType" />
        </wd-cell>
        <wd-cell title="是否已读">
          <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="detailData?.readStatus" />
        </wd-cell>
        <wd-cell title="阅读时间" :value="formatDateTime(detailData?.readTime)" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>
  </view>
</template>
