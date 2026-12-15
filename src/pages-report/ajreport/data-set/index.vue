<!-- 数据集列表页 -->
<script lang="ts" setup>
import type { AjDataSetPageReqVO, AjDataSetRespVO } from '@/api/report/ajreport/data-set'
import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'
import { getDataSetPage } from '@/api/report/ajreport/data-set'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import ReportCard from '../components/report-card.vue'
import { AJ_DATA_PERMISSIONS } from '@/pages-report/ajreport/utils'
import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<AjDataSetRespVO[]>([])
const queryParams = ref<AjDataSetPageReqVO>({})
const pagingRef = ref<any>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getDataSetPage({ ...queryParams.value, pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索列表：重置时不带条件 */
function handleQuery(data?: AjDataSetPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 查看数据集详情 */
function handleDetail(item: AjDataSetRespVO) {
  uni.navigateTo({ url: `/pages-report/ajreport/data-set/detail/index?id=${item.id}` })
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 初始化 */
onMounted(() => {
  uni.$on('report:aj:data-set:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('report:aj:data-set:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="数据集"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 无权限 -->
    <view
      v-if="!hasAccessByCodes([AJ_DATA_PERMISSIONS.SET_QUERY])"
      class="flex flex-1 flex-col items-center px-48rpx pt-200rpx text-center"
    >
      <wd-icon name="lock" size="96rpx" color="#faad14" />
      <view class="mt-24rpx text-30rpx text-[#333]">
        暂无数据集查看权限
      </view>
    </view>

    <template v-else>
      <!-- 搜索组件 -->
      <SearchForm @search="handleQuery" @reset="handleQuery" />

      <!-- 数据集列表 -->
      <z-paging
        ref="pagingRef"
        v-model="list"
        :fixed="false"
        class="min-h-0 flex-1"
        :default-page-size="10"
        :refresher-enabled="true"
        :inside-more="true"
        :loading-more-default-as-loading="true"
        empty-view-text="暂无数据集"
        @query="queryList"
      >
        <view class="p-24rpx">
          <view v-for="item in list" :key="item.id" @click="handleDetail(item)">
            <ReportCard :title="item.name" :code="item.code" icon="code">
              <template #tags>
                <dict-tag :type="DICT_TYPE.REPORT_AJ_DATA_SET_TYPE" :value="item.type" />
                <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
              </template>
              <view v-if="item.sourceCode">
                数据源：{{ item.sourceCode }}
              </view>
              <view v-if="item.description" class="truncate">
                {{ item.description }}
              </view>
              <view>更新时间：{{ formatDateTime(item.updateTime) }}</view>
            </ReportCard>
          </view>
        </view>
      </z-paging>
    </template>
  </view>
</template>
