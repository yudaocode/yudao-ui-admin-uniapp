<!-- AI 沙箱配置列表页：管理员登记执行后端（Docker、本机 Runner、远程 Runner），Agent 选择后在会话内执行命令、读写文件 -->
<script lang="ts" setup>
import type { AiSandboxConfigPageReqVO, AiSandboxConfigRespVO } from '@/api/ai1/sandbox'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteSandboxConfig, getSandboxConfigPage, updateSandboxConfigStatus } from '@/api/ai1/sandbox'
import { getSimpleUserList } from '@/api/system/user'
import { useAccess } from '@/hooks/useAccess'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'
import { navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const list = ref<AiSandboxConfigRespVO[]>([])
const queryParams = ref<AiSandboxConfigPageReqVO>({})
const pagingRef = ref<ZPagingRef<AiSandboxConfigRespVO>>()
const userMap = ref(new Map<number, string>()) // 用户编号 → 昵称

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getSandboxConfigPage({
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
function handleQuery(data?: AiSandboxConfigPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 可用用户的昵称：用户已删除时显示编号 */
function formatUserNames(userIds?: number[]) {
  return (userIds || []).map(userId => userMap.value.get(userId) || `用户#${userId}`).join('、')
}

/** 新增、编辑沙箱配置 */
function handleForm(item?: AiSandboxConfigRespVO) {
  uni.navigateTo({ url: `/pages-ai1/sandbox/form/index${item ? `?id=${item.id}` : ''}` })
}

/** 查看容器：按该配置筛选沙箱实例 */
function handleInstance(item: AiSandboxConfigRespVO) {
  uni.navigateTo({ url: `/pages-ai1/sandbox/instance/index?sandboxConfigId=${item.id}` })
}

/** 开启、停用：停用后下拉不再显示，已绑定的 Agent 执行时不挂沙箱工具，执行结束的容器随即回收 */
async function handleStatusChange(item: AiSandboxConfigRespVO) {
  const enable = item.status !== CommonStatusEnum.ENABLE
  try {
    await dialog.confirm({
      title: '提示',
      msg: enable
        ? `确认要开启沙箱配置【${item.name}】吗？`
        : `确认要停用沙箱配置【${item.name}】吗？停用后 Agent 下拉不再显示；已绑定的 Agent 执行时不挂沙箱工具，执行结束的容器随即回收，会话与文件保留，重新开启即恢复。`,
    })
  } catch {
    return
  }
  await updateSandboxConfigStatus(item.id, enable ? CommonStatusEnum.ENABLE : CommonStatusEnum.DISABLE)
  toast.success('修改成功')
  handleRefresh()
}

/** 删除：仍被 Agent 绑定、或仍有未回收的容器时由后端拒绝 */
async function handleDelete(item: AiSandboxConfigRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: `是否确认删除沙箱配置【${item.name}】？` })
  } catch {
    return
  }
  await deleteSandboxConfig(item.id)
  toast.success('删除成功')
  handleRefresh()
}

/** 初始化 */
onMounted(async () => {
  uni.$on('ai1:sandbox:reload', handleRefresh)
  const users = await getSimpleUserList()
  userMap.value = new Map(users.map(user => [user.id, user.nickname]))
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:sandbox:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="沙箱配置"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 配置列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无沙箱配置"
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
              <view class="mt-8rpx flex flex-wrap items-center gap-12rpx">
                <dict-tag :type="DICT_TYPE.AI_SANDBOX_BACKEND_TYPE" :value="item.backendType" />
                <wd-tag :type="item.reuseEnabled ? 'warning' : 'default'" variant="light">
                  {{ item.reuseEnabled ? '复用容器' : '独立容器' }}
                </wd-tag>
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view v-if="item.backendConfig?.image" class="break-all text-24rpx text-[#666]">
            容器镜像：{{ item.backendConfig.image }}
          </view>
          <view v-if="item.backendConfig?.host" class="mt-8rpx break-all text-24rpx text-[#666]">
            远程主机：{{ item.backendConfig.username }}@{{ item.backendConfig.host }}:{{ item.backendConfig.port }}
          </view>
          <view class="mt-8rpx break-all text-24rpx" :class="item.userIds?.length ? 'text-[#666]' : 'text-[#fa8c16]'">
            可用用户：{{ item.userIds?.length ? formatUserNames(item.userIds) : '未授权任何用户' }}
          </view>
          <view class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#999]">
            绑定 Agent：{{ item.agentNames?.join('、') }}
          </view>
          <view class="mt-8rpx text-24rpx text-[#666]">
            未回收容器：{{ item.activeInstanceCount }}
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            创建时间：{{ formatDateTime(item.createTime) }}
          </view>
          <!-- 操作：查看容器、编辑、开启 / 停用、删除 -->
          <view
            v-if="hasAccessByCodes(['ai1:sandbox:query', 'ai1:sandbox:update', 'ai1:sandbox:delete'])"
            class="mt-16rpx flex flex-wrap justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx"
          >
            <wd-button v-if="hasAccessByCodes(['ai1:sandbox:query'])" size="small" variant="plain" @click="handleInstance(item)">
              查看容器
            </wd-button>
            <template v-if="hasAccessByCodes(['ai1:sandbox:update'])">
              <wd-button size="small" variant="plain" @click="handleForm(item)">
                编辑
              </wd-button>
              <wd-button
                size="small"
                variant="plain"
                :type="item.status === CommonStatusEnum.ENABLE ? 'warning' : 'success'"
                @click="handleStatusChange(item)"
              >
                {{ item.status === CommonStatusEnum.ENABLE ? '停用' : '开启' }}
              </wd-button>
            </template>
            <wd-button v-if="hasAccessByCodes(['ai1:sandbox:delete'])" size="small" variant="plain" type="danger" @click="handleDelete(item)">
              删除
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['ai1:sandbox:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm()"
    />
  </view>
</template>
