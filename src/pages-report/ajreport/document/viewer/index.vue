<!-- 数据报表查看页 -->
<script lang="ts" setup>
import type { AjParamGroup } from '../../utils/params'
import type { AjDocumentFile } from '@/api/report/ajreport/document'
import type { AjReportRespVO } from '@/api/report/ajreport/report'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'
import { exportDocument, previewDocument, printDocument } from '@/api/report/ajreport/document'
import { getReportByCode } from '@/api/report/ajreport/report'
import { useAccess } from '@/hooks/useAccess'
import { decodeUrlText, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatFileSize } from '@/utils/download'
import { AJ_DOCUMENT_TYPES, AJ_EXCEL_EXPORT_TYPE, AJ_REPORT_TYPE, AJ_VIEW_PERMISSIONS } from '../../utils/constants'
import QueryParamField from './modules/query-param-field.vue'
import { cleanExpiredReportFiles, openReportFile } from '../../utils/file'
import { buildParamGroups, buildSetParamText, parseExcelParamConfigs, parseSetParam } from '../../utils/params'

const props = defineProps<{
  reportCode?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const report = ref<AjReportRespVO>()
const previewFile = ref<AjDocumentFile>() // 预览 PDF
const loadError = ref('') // 加载或生成失败的提示
const loading = ref(false) // 加载报表、生成预览中：防止重复请求
const exporting = ref(false) // 原格式导出状态
const paramGroups = ref<AjParamGroup[]>([]) // 查询表单
const submittedSetParam = ref<string>() // 最近一次提交的查询参数 JSON：PDF 预览与原格式导出共用；读到参数声明前为空
let initialParamGroups = '' // 打开页面时的查询表单，重置用

const hasParams = computed(() => paramGroups.value.some(group => group.children.length > 0))
const showGroupName = computed(() => paramGroups.value.filter(group => group.children.length > 0).length > 1)
const formDirty = computed(() => submittedSetParam.value != null
  && buildSetParamText(paramGroups.value) !== submittedSetParam.value)

const exportOption = computed(() => {
  if (report.value?.type === AJ_REPORT_TYPE.EXCEL) {
    return { label: '导出 Excel', ext: 'xlsx', exportType: AJ_EXCEL_EXPORT_TYPE.EXCEL }
  }
  if (report.value?.type === AJ_REPORT_TYPE.WORD) {
    return { label: '导出 Word', ext: 'docx', exportType: undefined }
  }
  return undefined
}) // 原格式导出：Excel 导出 xlsx，Word 导出 docx；PDF 报表的预览即原格式

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-report/ajreport/document/index')
}

/** 读取错误提示：接口业务错误为 msg，文件请求、网络错误为 message */
function getErrorMessage(error: any, defaultMessage: string) {
  return error?.msg || error?.message || defaultMessage
}

/** 加载报表基本信息：服务端校验查看权限、可见范围和启用状态 */
async function getDetail() {
  const reportCode = decodeUrlText(props.reportCode)
  if (!reportCode) {
    loadError.value = '缺少报表编码'
    return false
  }
  try {
    report.value = await getReportByCode(reportCode)
  } catch (error: any) {
    loadError.value = getErrorMessage(error, '报表不存在或无权查看')
    return false
  }
  if (!AJ_DOCUMENT_TYPES.includes(report.value.type)) {
    loadError.value = '该报表不是数据报表，请在对应列表中查看'
    return false
  }
  return true
}

/**
 * 读取查询参数：预览接口返回已声明的参数及默认值，Excel 另从快照读控件设置；不调用设计接口。
 * 表单按原值渲染，提交值由表单生成，保证 PDF、导出与画面上的条件一致
 */
async function loadParams() {
  try {
    const data = await previewDocument({ reportCode: report.value!.code })
    const configs = report.value!.type === AJ_REPORT_TYPE.EXCEL ? parseExcelParamConfigs(data?.content) : undefined
    paramGroups.value = buildParamGroups(parseSetParam(data?.setParam), configs)
  } catch (error: any) {
    loadError.value = getErrorMessage(error, '报表查询参数读取失败')
    return false
  }
  initialParamGroups = JSON.stringify(paramGroups.value)
  submittedSetParam.value = buildSetParamText(paramGroups.value)
  return true
}

/** 生成预览 PDF：Excel 导出为 PDF，Word 走打印排版，PDF 报表直接导出；都带最近一次提交的查询参数 */
async function generatePreview() {
  const reportCode = report.value!.code
  const setParam = submittedSetParam.value
  previewFile.value = undefined
  try {
    if (report.value!.type === AJ_REPORT_TYPE.WORD) {
      previewFile.value = await printDocument({ reportCode, setParam })
    } else if (report.value!.type === AJ_REPORT_TYPE.EXCEL) {
      previewFile.value = await exportDocument({ reportCode, setParam, exportType: AJ_EXCEL_EXPORT_TYPE.PDF }, 'pdf')
    } else {
      previewFile.value = await exportDocument({ reportCode, setParam }, 'pdf')
    }
  } catch (error: any) {
    previewFile.value = undefined
    loadError.value = getErrorMessage(error, '报表文件生成失败')
  }
}

/** 加载并生成预览：基本信息、查询参数没加载成功时先加载；进行中时忽略重复点击 */
async function loadPreview() {
  if (loading.value) {
    return
  }
  loading.value = true
  loadError.value = ''
  try {
    if ((report.value || await getDetail()) && (submittedSetParam.value != null || await loadParams())) {
      await generatePreview()
    }
  } finally {
    loading.value = false
  }
}

/** 重试、重新生成：沿用最近一次提交的查询参数 */
function handleRetry() {
  loadPreview()
}

/** 查询：按表单里的条件重新生成预览，导出同步使用 */
function handleQuery() {
  if (loading.value || submittedSetParam.value == null) {
    return
  }
  submittedSetParam.value = buildSetParamText(paramGroups.value)
  loadPreview()
}

/** 重置：表单回到打开页面时的条件并重新查询 */
function handleReset() {
  if (loading.value || !initialParamGroups) {
    return
  }
  paramGroups.value = JSON.parse(initialParamGroups)
  handleQuery()
}

/** 打开预览 PDF */
async function handleOpenPreview() {
  if (!previewFile.value || !report.value) {
    return
  }
  try {
    await openReportFile(previewFile.value, report.value.code)
  } catch (error: any) {
    toast.show(getErrorMessage(error, '报表文件打开失败'))
  }
}

/** 导出原格式文件 */
async function handleExport() {
  if (!report.value || !exportOption.value || exporting.value || submittedSetParam.value == null) {
    return
  }
  const { ext, exportType } = exportOption.value
  exporting.value = true
  try {
    const file = await exportDocument({ reportCode: report.value.code, setParam: submittedSetParam.value, exportType }, ext)
    await openReportFile(file, report.value.code)
  } catch (error: any) {
    toast.show(getErrorMessage(error, '报表文件导出失败'))
  } finally {
    exporting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  if (hasAccessByCodes(AJ_VIEW_PERMISSIONS.DOCUMENT)) {
    cleanExpiredReportFiles()
    loadPreview()
  }
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      :title="report?.name || '报表预览'"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 无权限 -->
    <view
      v-if="!hasAccessByCodes(AJ_VIEW_PERMISSIONS.DOCUMENT)"
      class="flex flex-col items-center px-48rpx pt-200rpx text-center"
    >
      <wd-icon name="lock" size="96rpx" color="#faad14" />
      <view class="mt-24rpx text-30rpx text-[#333]">
        暂无数据报表查看权限
      </view>
      <view class="mt-12rpx text-26rpx text-[#999]">
        请联系管理员分配数据报表的查询或设计权限
      </view>
    </view>

    <template v-else>
      <!-- 报表信息 -->
      <wd-cell-group border>
        <wd-cell title="报表名称" :value="report?.name || '-'" />
        <wd-cell title="报表编码" :value="reportCode || '-'" />
        <wd-cell title="报表类型">
          <dict-tag v-if="report?.type" :type="DICT_TYPE.REPORT_AJ_REPORT_TYPE" :value="report.type" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="状态">
          <dict-tag v-if="report?.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="report.status" />
          <text v-else>-</text>
        </wd-cell>
      </wd-cell-group>

      <!-- 查询条件：只按预览接口声明的参数显示 -->
      <view v-if="hasParams" class="m-24rpx rounded-12rpx bg-white p-32rpx shadow-sm">
        <view class="mb-8rpx text-30rpx text-[#333] font-bold">
          查询条件
        </view>
        <template v-for="group in paramGroups" :key="group.name">
          <view v-if="showGroupName && group.children.length" class="mt-16rpx text-26rpx text-[#666]">
            {{ group.name }}
          </view>
          <QueryParamField
            v-for="param in group.children"
            :key="`${group.name}.${param.name}`"
            v-model="param.value"
            :label="param.label"
            :setting="param.config"
          />
        </template>
        <view v-if="formDirty" class="mt-16rpx text-24rpx text-[#faad14]">
          查询条件已修改，点击「查询」后预览和导出按新条件生成
        </view>
        <view class="mt-24rpx flex gap-24rpx">
          <wd-button class="flex-1" variant="plain" :disabled="loading" @click="handleReset">
            重置
          </wd-button>
          <wd-button class="flex-1" type="primary" :loading="loading" @click="handleQuery">
            查询
          </wd-button>
        </view>
      </view>

      <!-- 预览区域 -->
      <view class="m-24rpx rounded-12rpx bg-white p-32rpx shadow-sm">
        <view v-if="loadError" class="flex flex-col items-center text-center">
          <wd-icon name="exclamation-circle" size="80rpx" color="#ff4d4f" />
          <view class="mt-16rpx text-28rpx text-[#333]">
            {{ loadError }}
          </view>
          <wd-button class="mt-32rpx" variant="plain" :loading="loading" @click="handleRetry">
            重试
          </wd-button>
        </view>
        <view v-else-if="!previewFile" class="flex flex-col items-center py-24rpx text-center">
          <wd-loading />
          <view class="mt-16rpx text-26rpx text-[#999]">
            {{ submittedSetParam != null ? '正在按查询条件生成 PDF 预览...' : '加载中...' }}
          </view>
        </view>
        <view v-else class="flex flex-col items-center text-center">
          <wd-icon name="file-pdf" size="96rpx" color="#ff4d4f" />
          <view class="mt-16rpx text-28rpx text-[#333]">
            PDF 预览已生成（{{ formatFileSize(previewFile.size) }}）
          </view>
          <wd-button class="mt-32rpx w-full" type="primary" block :disabled="loading" @click="handleOpenPreview">
            打开 PDF 预览
          </wd-button>
          <wd-button class="mt-20rpx w-full" variant="plain" block :loading="loading" @click="handleRetry">
            重新生成
          </wd-button>
        </view>
      </view>

      <!-- 原格式导出 -->
      <view v-if="exportOption" class="mx-24rpx rounded-12rpx bg-white p-32rpx shadow-sm">
        <wd-button block variant="plain" :loading="exporting" :disabled="submittedSetParam == null || loading" @click="handleExport">
          {{ exportOption.label }}
        </wd-button>
      </view>

      <!-- 查看说明 -->
      <view class="mx-24rpx mt-24rpx text-24rpx text-[#999] leading-40rpx">
        移动端由服务端按上方查询条件生成 PDF，用系统文档查看器打开，导出原格式使用相同的查询条件；在线交互查看、报表设计请使用电脑端管理后台。
      </view>
    </template>
  </view>
</template>
