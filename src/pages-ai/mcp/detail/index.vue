<!-- MCP 详情页 -->
<script lang="ts" setup>
import type { AiMcpRespVO } from '@/api/ai/mcp'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteMcpMy, getMcp, getMcpMy, updateMcpPublicStatus } from '@/api/ai/mcp'
import { useAccess } from '@/hooks/useAccess'
import { formatMcpDisplayUrl, getMcpTransportLabel } from '@/pages-ai/utils'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import McpToolList from '../components/mcp-tool-list.vue'

const props = defineProps<{
  id?: number | any
  scene?: string // 场景：manager - 控制台预览（get）；为空 - 我的 MCP（get-my）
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
const isManager = computed(() => props.scene === 'manager') // 是否控制台预览
const detailData = ref<AiMcpRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus(isManager.value ? '/pages-ai/mcp/manager/index' : '/pages-ai/mcp/index')
}

/** 加载详情：按场景使用各自权限的接口 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = isManager.value ? await getMcp(id) : await getMcpMy(id)
  } finally {
    toast.close()
  }
}

/** 编辑 MCP */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-ai/mcp/form/index?id=${id}` })
}

/** 删除 MCP */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  const agentNames = detailData.value?.agentNames
  const agentTip = agentNames?.length ? `被 Agent【${agentNames.join('、')}】引用，` : ''
  try {
    await dialog.confirm({ title: '提示', msg: `${agentTip}是否确认删除该 MCP？` })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteMcpMy(id)
    toast.success('删除成功')
    uni.$emit('ai1:mcp:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 公开 / 不公开 */
async function handlePublicStatus() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  if (!detailData.value) {
    return
  }
  const publicStatus = !detailData.value.publicStatus
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认要将MCP【${detailData.value.name}】设为【${publicStatus ? '公开' : '不公开'}】吗？`,
    })
  } catch {
    return
  }
  await updateMcpPublicStatus(id, publicStatus)
  toast.success('操作成功')
  uni.$emit('ai1:mcp:reload') // 刷新本页与列表
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:mcp:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:mcp:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container pb-160rpx">
    <!-- 导航栏 -->
    <wd-navbar
      :title="isManager ? 'MCP 预览' : 'MCP 详情'"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 基本信息：只读摘要，不含请求头、配置 -->
    <wd-cell-group border>
      <wd-cell title="MCP 名称" :value="detailData?.name" />
      <wd-cell title="传输方式" :value="getMcpTransportLabel(detailData?.transport)" />
      <wd-cell title="服务地址" :value="detailData ? formatMcpDisplayUrl(detailData) : ''" />
      <wd-cell title="状态">
        <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
      </wd-cell>
      <wd-cell v-if="isManager" title="创建者" :value="detailData?.userId ? `用户#${detailData.userId}` : ''" />
      <wd-cell v-if="isManager" title="公开状态" :value="detailData?.publicStatus ? '已公开' : '未公开'" />
      <wd-cell title="请求超时" :value="detailData?.requestTimeoutMs ? `${detailData.requestTimeoutMs} ms` : '默认 60000 ms'" />
      <wd-cell title="引用 Agent" :value="detailData?.agentNames?.join('、')" />
      <wd-cell title="描述" :value="detailData?.description" />
      <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
    </wd-cell-group>

    <!-- 工具列表 -->
    <view class="mx-24rpx mt-24rpx rounded-12rpx bg-white p-24rpx">
      <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
        工具列表（允许 {{ detailData?.allowedTools?.length ?? 0 }} / 已发现 {{ detailData?.toolSchemas?.length ?? 0 }}）
      </view>
      <McpToolList
        :tools="detailData?.toolSchemas"
        :allowed-tools="detailData?.allowedTools"
        show-allowed
        empty-text="暂无已发现的工具"
      />
    </view>

    <!-- 底部操作按钮 -->
    <view v-if="isManager ? hasAccessByCodes(['ai1:mcp:public']) : hasAccessByCodes(['ai1:mcp:update', 'ai1:mcp:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <template v-if="isManager">
          <wd-button class="flex-1" :type="detailData?.publicStatus ? 'warning' : 'success'" :disabled="!detailData" @click="handlePublicStatus">
            {{ detailData?.publicStatus ? '不公开' : '公开' }}
          </wd-button>
        </template>
        <template v-else>
          <wd-button v-if="hasAccessByCodes(['ai1:mcp:update'])" class="flex-1" type="warning" @click="handleEdit">
            编辑
          </wd-button>
          <wd-button v-if="hasAccessByCodes(['ai1:mcp:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
            删除
          </wd-button>
        </template>
      </view>
    </view>
  </view>
</template>
