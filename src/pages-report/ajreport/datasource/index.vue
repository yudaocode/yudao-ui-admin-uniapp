<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="数据源"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 无权限 -->
    <view
      v-if="!hasAccessByCodes([AJ_DATA_PERMISSIONS.SOURCE_QUERY])"
      class="flex flex-1 flex-col items-center px-48rpx pt-200rpx text-center"
    >
      <wd-icon name="lock" size="96rpx" color="#faad14" />
      <view class="mt-24rpx text-30rpx text-[#333]">
        暂无数据源查看权限
      </view>
    </view>

    <template v-else>
      <!-- 搜索组件 -->
      <SearchForm @search="handleQuery" @reset="handleQuery" />

      <!-- 数据源列表 -->
      <z-paging
        ref="pagingRef"
        v-model="list"
        :fixed="false"
        class="min-h-0 flex-1"
        :default-page-size="10"
        :refresher-enabled="true"
        :inside-more="true"
        :loading-more-default-as-loading="true"
        empty-view-text="暂无数据源"
        @query="queryList"
      >
        <view class="p-24rpx">
          <view v-for="item in list" :key="item.id" @click="handleDetail(item)">
            <ReportCard :title="item.name" :code="item.code" icon="storage">
              <template #tags>
                <dict-tag :type="DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE" :value="item.type" />
                <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
              </template>
              <view v-if="item.description" class="truncate">
                {{ item.description }}
              </view>
              <view>更新时间：{{ formatDateTime(item.updateTime) || '-' }}</view>
            </ReportCard>
          </view>
        </view>
      </z-paging>
    </template>
  </view>
</template>

<script lang="ts" setup>
import type { AjDataSourceRespVO } from '@/api/report/ajreport/datasource'
import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'
import { getDataSourcePage } from '@/api/report/ajreport/datasource'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import ReportCard from '../components/report-card.vue'
import { AJ_DATA_PERMISSIONS } from '../utils/constants'
import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<AjDataSourceRespVO[]>([]) // 列表数据
const queryParams = ref<Record<string, any>>({}) // 查询参数
const pagingRef = ref<any>() // 分页组件引用

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查询数据源列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getDataSourcePage({ ...queryParams.value, pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索、重置：按名称、编码查询 */
function handleQuery(data?: Record<string, any>) {
  queryParams.value = { ...data }
  pagingRef.value?.reload()
}

/** 查看详情 */
function handleDetail(item: AjDataSourceRespVO) {
  uni.navigateTo({ url: `/pages-report/ajreport/datasource/detail/index?id=${item.id}` })
}

/** 刷新列表 */
function reload() {
  pagingRef.value?.reload()
}

/** 初始化 */
onMounted(() => {
  uni.$on('report:aj:data-source:reload', reload)
})

/** 卸载 */
onUnload(() => {
  uni.$off('report:aj:data-source:reload', reload)
})
</script>
