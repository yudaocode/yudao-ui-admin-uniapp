<!-- 报表分享列表页 -->
<script lang="ts" setup>
import type { AjSharePageReqVO, AjShareRespVO } from '@/api/report/ajreport/share'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'
import { delayShare, deleteShare, getSharePage } from '@/api/report/ajreport/share'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import ReportCard from '../components/report-card.vue'
import { AJ_SHARE_PERMISSIONS } from '../utils/constants'
import { buildShareLinkUrl, useAdminWeb } from '../utils/web'
import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const { openAdminWeb } = useAdminWeb(dialog) // 与页面共用弹框实例
const list = ref<AjShareRespVO[]>([])
const queryParams = ref<AjSharePageReqVO>({})
const pagingRef = ref<any>()
const actionVisible = ref(false)
const actionItem = ref<AjShareRespVO>()
let acting = false
const manageActions = computed(() => {
  const actions: { name: string, value: string }[] = []
  if (hasAccessByCodes([AJ_SHARE_PERMISSIONS.DELAY])) {
    actions.push({ name: '延期 1 天', value: '1' }, { name: '延期 1 周', value: '7' }, { name: '延期 1 月', value: '30' })
  }
  if (hasAccessByCodes([AJ_SHARE_PERMISSIONS.DELETE])) {
    actions.push({ name: '删除', value: 'delete' })
  }
  return actions
}) // 按权限可用的操作：延期在原过期时间上顺延

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getSharePage({ ...queryParams.value, pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索列表 */
function handleQuery(data?: AjSharePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 是否已过期：永久有效（有效天数 0）不过期 */
function isExpired(item: AjShareRespVO) {
  return item.validDays !== 0 && !!item.expireTime && new Date(item.expireTime).getTime() < Date.now()
}

/** 分享链接：未配置管理后台地址时为空 */
function getShareUrl(item: AjShareRespVO) {
  return buildShareLinkUrl(item.code)
}

/** 复制链接：分享码不回显，只复制链接 */
function handleCopy(item: AjShareRespVO) {
  const url = getShareUrl(item)
  if (!url) {
    dialog.alert({ title: '无法复制', msg: '当前未配置管理后台地址（VITE_ADMIN_WEB_BASEURL），无法生成可访问的分享链接。' })
    return
  }
  uni.setClipboardData({ data: url, success: () => toast.success('复制成功') })
}

/** 打开分享页：访问者看到的报表正文 */
function handleOpen(item: AjShareRespVO) {
  openAdminWeb(getShareUrl(item), '分享页', '分享页在浏览器中渲染报表正文', true)
}

/** 打开操作菜单 */
function openActions(item: AjShareRespVO) {
  actionItem.value = item
  actionVisible.value = true
}

/** 执行选中的操作：处理中忽略重复触发，避免重复延期、重复弹确认框 */
async function handleAction({ item }: { item: { value: string } }) {
  const action = item.value
  const row = actionItem.value
  if (!action || !row?.id || acting) {
    return
  }
  acting = true
  try {
    if (action === 'delete') {
      try {
        await dialog.confirm({ title: '提示', msg: `是否确认删除【${row.reportName}】的分享？删除后链接将无法访问。` })
      } catch {
        return
      }
      await deleteShare(row.id)
      toast.success('删除成功')
    } else {
      await delayShare({ id: row.id, validDays: Number(action) })
      toast.success('延期成功')
    }
    handleRefresh()
  } finally {
    acting = false
  }
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="报表分享"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 无权限 -->
    <view
      v-if="!hasAccessByCodes([AJ_SHARE_PERMISSIONS.QUERY])"
      class="flex flex-1 flex-col items-center px-48rpx pt-200rpx text-center"
    >
      <wd-icon name="lock" size="96rpx" color="#faad14" />
      <view class="mt-24rpx text-30rpx text-[#333]">
        暂无报表分享查看权限
      </view>
      <view class="mt-12rpx text-26rpx text-[#999]">
        请联系管理员分配报表分享的查询权限
      </view>
    </view>

    <template v-else>
      <!-- 搜索组件 -->
      <SearchForm @search="handleQuery" @reset="handleReset" />

      <!-- 分享列表 -->
      <z-paging
        ref="pagingRef"
        v-model="list"
        :fixed="false"
        class="min-h-0 flex-1"
        :default-page-size="10"
        :refresher-enabled="true"
        :inside-more="true"
        :loading-more-default-as-loading="true"
        empty-view-text="暂无分享"
        @query="queryList"
      >
        <view class="p-24rpx">
          <ReportCard
            v-for="item in list"
            :key="item.id"
            :title="item.reportName"
            :code="item.reportCode"
            icon="share-alt"
          >
            <template #tags>
              <dict-tag v-if="item.reportType" :type="DICT_TYPE.REPORT_AJ_REPORT_TYPE" :value="item.reportType" />
              <wd-tag v-if="isExpired(item)" type="danger" variant="plain">
                已过期
              </wd-tag>
            </template>
            <view>分享编码：{{ item.code }}</view>
            <view class="flex items-center gap-8rpx">
              有效期：<dict-tag :type="DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS" :value="item.validDays" />
            </view>
            <view>过期时间：{{ item.validDays === 0 || !item.expireTime ? '永久有效' : formatDateTime(item.expireTime) }}</view>
            <view>分享码：{{ item.passwordEnabled ? '已设置' : '未设置' }}</view>
            <template #actions>
              <wd-button v-if="manageActions.length" size="small" variant="plain" @click="openActions(item)">
                更多
              </wd-button>
              <wd-button size="small" variant="plain" @click="handleOpen(item)">
                打开
              </wd-button>
              <wd-button size="small" type="primary" @click="handleCopy(item)">
                复制链接
              </wd-button>
            </template>
          </ReportCard>
        </view>
      </z-paging>

      <!-- 更多操作菜单 -->
      <wd-action-sheet v-model="actionVisible" :actions="manageActions" @select="handleAction" />
    </template>
  </view>
</template>
