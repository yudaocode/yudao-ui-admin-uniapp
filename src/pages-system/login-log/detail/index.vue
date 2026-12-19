<!-- 登录日志详情页 -->
<script lang="ts" setup>
import type { LoginLogRespVO } from '@/api/system/login-log'

import { onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getLoginLog } from '@/api/system/login-log'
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
const detailData = ref<LoginLogRespVO>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/login-log/index')
}

/** 加载登录日志详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getLoginLog(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="登录日志详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="日志编号" :value="detailData?.id" />
        <wd-cell title="登录类型">
          <dict-tag :type="DICT_TYPE.SYSTEM_LOGIN_TYPE" :value="detailData?.logType" />
        </wd-cell>
        <wd-cell title="用户名称" :value="detailData?.username" />
        <wd-cell title="登录地址" :value="detailData?.userIp" />
        <wd-cell title="浏览器" :value="detailData?.userAgent" />
        <wd-cell title="登录结果">
          <dict-tag :type="DICT_TYPE.SYSTEM_LOGIN_RESULT" :value="detailData?.result" />
        </wd-cell>
        <wd-cell title="登录时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>
  </view>
</template>
