<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="Skills 配置"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 快捷操作：市场、ZIP 导入 -->
    <view class="flex shrink-0 gap-16rpx px-24rpx pb-8rpx pt-16rpx">
      <wd-button class="flex-1" size="small" variant="plain" icon="store" @click="handleMarket">
        Skills 市场
      </wd-button>
      <wd-button
        v-if="hasAccessByCodes(['ai1:skill:create'])"
        class="flex-1"
        size="small"
        type="success"
        variant="plain"
        icon="upload"
        :loading="importing"
        @click="handleImport"
      >
        ZIP 导入
      </wd-button>
    </view>

    <!-- 技能列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无技能"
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
          @click="handleDetail(item)"
        >
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1">
              <view class="break-all text-32rpx text-[#333] font-semibold">
                {{ item.name || '-' }}
              </view>
              <view class="mt-8rpx text-24rpx text-[#999]">
                版本：{{ item.version || '-' }} / 文件数：{{ item.fileCount ?? 0 }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view class="line-clamp-2 break-all text-26rpx text-[#666]">
            {{ item.description || '-' }}
          </view>
          <view class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#999]">
            引用 Agent：{{ item.agentNames?.length ? item.agentNames.join('、') : '-' }}
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            更新时间：{{ formatDateTime(item.updateTime) || '-' }}
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['ai1:skill:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleAdd"
    />
  </view>
</template>

<script lang="ts" setup>
import type { AiSkillRespVO } from '@/api/ai1/skill'
import { onUnload } from '@dcloudio/uni-app'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'
import { getSkillMyPage, importSkillMy } from '@/api/ai1/skill'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import SearchForm from './modules/search-form.vue'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const list = ref<AiSkillRespVO[]>([]) // 列表数据
const queryParams = ref<Record<string, any>>({}) // 查询参数
const pagingRef = ref<any>() // 分页组件引用
const importing = ref(false) // ZIP 导入中

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询我的技能列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getSkillMyPage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索按钮操作 */
function handleQuery(data?: Record<string, any>) {
  queryParams.value = { ...data }
  reload()
}

/** 重置按钮操作 */
function handleReset() {
  handleQuery()
}

/** 重新加载 */
function reload() {
  pagingRef.value?.reload()
}

/** 新增技能 */
function handleAdd() {
  uni.navigateTo({ url: '/pages-ai1/skill/form/index' })
}

/** 查看技能详情 */
function handleDetail(item: AiSkillRespVO) {
  uni.navigateTo({ url: `/pages-ai1/skill/detail/index?id=${item.id}` })
}

/** 打开 Skills 市场 */
function handleMarket() {
  uni.navigateTo({ url: '/pages-ai1/skill/market/index' })
}

/** ZIP 导入：H5 使用 chooseFile，微信小程序使用 chooseMessageFile */
function handleImport() {
  // #ifdef MP-WEIXIN
  uni.chooseMessageFile({
    count: 1,
    type: 'file',
    extension: ['zip'],
    success: (res) => {
      const file = res.tempFiles[0]
      doImport(file.path, file.name)
    },
  })
  // #endif
  // #ifndef MP-WEIXIN
  uni.chooseFile({
    count: 1,
    extension: ['.zip'],
    success: (res) => {
      const file = (res.tempFiles as any[])[0]
      doImport(file.path, file.name)
    },
  })
  // #endif
}

/** 上传 ZIP：单个 ZIP 对应一个技能，根级必须有 SKILL.md；导入后默认私有 */
async function doImport(filePath: string, name: string) {
  if (!name?.toLowerCase().endsWith('.zip')) {
    toast.warning('请选择 .zip 文件')
    return
  }
  importing.value = true
  try {
    await importSkillMy(filePath)
    toast.success('导入成功')
    reload()
  } catch (error: any) {
    toast.error(error?.message || '导入失败')
  } finally {
    importing.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:skill:reload', reload)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:skill:reload', reload)
})
</script>
