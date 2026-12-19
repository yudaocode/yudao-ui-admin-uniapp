<!-- 摘要库列表页 -->
<script lang="ts" setup>
import type { FmsDigestRespVO } from '@/api/fms/config/digest'

import { onUnload } from '@dcloudio/uni-app'

import { getDigestList } from '@/api/fms/config/digest'
import AccountSetSwitch from '@/components/fms-account-set/account-set-switch.vue'
import { useAccess } from '@/hooks/useAccess'
import { useFmsStore } from '@/store/fms'
import { navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const fmsStore = useFmsStore()
const list = ref<FmsDigestRespVO[]>([])
const pagingRef = ref<ZPagingRef<FmsDigestRespVO>>()

const canCreate = computed(() => fmsStore.isAccountSetWritable && hasAccessByCodes(['fms:config:digest:create'])) // 当前账套可写且有新增权限时才允许新增

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载摘要列表（账套级全量列表，不分页） */
async function queryList() {
  const accountSetId = fmsStore.accountSet?.id
  if (!accountSetId) {
    pagingRef.value?.complete([])
    return
  }
  try {
    const data = await getDigestList(accountSetId)
    pagingRef.value?.complete(data)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 新增摘要 */
function handleForm() {
  uni.navigateTo({ url: '/pages-fms/config/digest/form/index' })
}

/** 查看摘要详情 */
function handleDetail(item: FmsDigestRespVO) {
  uni.navigateTo({ url: `/pages-fms/config/digest/detail/index?id=${item.id}` })
}

/** 初始化 */
onMounted(async () => {
  await fmsStore.loadAccountSetList()
  uni.$on('fms:config:digest:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('fms:config:digest:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="摘要库"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 账套切换 -->
    <view class="p-24rpx pb-0">
      <AccountSetSwitch @change="handleRefresh" />
    </view>
    <template v-if="fmsStore.accountSet">
      <!-- 摘要列表 -->
      <z-paging
        ref="pagingRef"
        v-model="list"
        :fixed="false"
        class="min-h-0 flex-1"
        :refresher-enabled="true"
        empty-view-text="暂无摘要数据"
        @query="queryList"
      >
        <view class="p-24rpx">
          <view
            v-for="item in list"
            :key="item.id"
            class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
            @click="handleDetail(item)"
          >
            <view class="mb-12rpx text-32rpx text-[#333] leading-normal">
              {{ item.content }}
            </view>
            <view class="text-28rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">创建时间：</text>{{ formatDateTime(item.createTime) }}
            </view>
          </view>
        </view>
      </z-paging>

      <!-- 新增按钮 -->
      <wd-fab
        v-if="canCreate"
        position="right-bottom"
        type="primary"
        :expandable="false"
        @click="handleForm"
      />
    </template>
  </view>
</template>
