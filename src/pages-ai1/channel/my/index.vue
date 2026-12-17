<!-- 我的消息渠道列表页：飞书、钉钉、企业微信、邮件渠道，只用于推送 -->
<script lang="ts" setup>
import type { AiChannelPageReqVO, AiChannelRespVO } from '@/api/ai1/channel'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { checkChannelMy, deleteChannelMy, getChannelMyPage, updateChannelStatusMy } from '@/api/ai1/channel'
import { useAccess } from '@/hooks/useAccess'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'
import { navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from '../components/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const list = ref<AiChannelRespVO[]>([])
const queryParams = ref<AiChannelPageReqVO>({})
const pagingRef = ref<ZPagingRef<AiChannelRespVO>>()
const checkingId = ref<number>() // 正在检测连接的渠道编号

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getChannelMyPage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data?: AiChannelPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增、编辑渠道 */
function handleForm(item?: AiChannelRespVO) {
  uni.navigateTo({ url: `/pages-ai1/channel/my/form/index${item ? `?id=${item.id}` : ''}` })
}

/** 检测连接：飞书、钉钉、企业微信会往群里发一条测试消息，邮件只做 SMTP 连接与认证 */
async function handleCheck(item: AiChannelRespVO) {
  if (checkingId.value) {
    return
  }
  checkingId.value = item.id
  try {
    const result = await checkChannelMy(item.id)
    if (result.success) {
      toast.success(`渠道【${item.name}】连接正常`)
    } else {
      dialog.alert({ title: '连接异常', msg: `渠道【${item.name}】连接异常：${result.message}` })
    }
  } finally {
    checkingId.value = undefined
  }
}

/** 启用、停用渠道 */
async function handleStatusChange(item: AiChannelRespVO) {
  const status = item.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认要${status === CommonStatusEnum.ENABLE ? '启用' : '停用'}渠道【${item.name}】吗？`,
    })
  } catch {
    return
  }
  await updateChannelStatusMy(item.id, status)
  toast.success('修改成功')
  handleRefresh()
}

/** 删除渠道 */
async function handleDelete(item: AiChannelRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: `是否确认删除渠道【${item.name}】？` })
  } catch {
    return
  }
  await deleteChannelMy(item.id)
  toast.success('删除成功')
  handleRefresh()
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:channel:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:channel:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="消息渠道"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 说明 -->
    <view class="mx-24rpx mt-16rpx shrink-0 rounded-12rpx bg-[#e6f4ff] px-20rpx py-14rpx text-24rpx text-[#1677ff] leading-38rpx">
      渠道用于工作流「渠道消息」节点与定时任务结果推送：只推送，不接收入站消息。
    </view>

    <!-- 渠道列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无消息渠道"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="mb-12rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1">
              <view class="break-all text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
              <view class="mt-8rpx">
                <dict-tag :type="DICT_TYPE.AI_CHANNEL_TYPE" :value="item.type" />
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view v-if="item.remark" class="line-clamp-2 break-all text-24rpx text-[#999]">
            {{ item.remark }}
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            创建时间：{{ formatDateTime(item.createTime) }}
          </view>
          <!-- 操作：检测连接、编辑、启用 / 停用、删除 -->
          <view
            v-if="hasAccessByCodes(['ai1:channel:update', 'ai1:channel:delete'])"
            class="mt-16rpx flex flex-wrap justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx"
          >
            <template v-if="hasAccessByCodes(['ai1:channel:update'])">
              <wd-button size="small" variant="plain" :loading="checkingId === item.id" @click="handleCheck(item)">
                检测连接
              </wd-button>
              <wd-button size="small" variant="plain" @click="handleForm(item)">
                编辑
              </wd-button>
              <wd-button
                size="small"
                variant="plain"
                :type="item.status === CommonStatusEnum.ENABLE ? 'warning' : 'success'"
                @click="handleStatusChange(item)"
              >
                {{ item.status === CommonStatusEnum.ENABLE ? '停用' : '启用' }}
              </wd-button>
            </template>
            <wd-button v-if="hasAccessByCodes(['ai1:channel:delete'])" size="small" variant="plain" type="danger" @click="handleDelete(item)">
              删除
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['ai1:channel:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm()"
    />
  </view>
</template>
