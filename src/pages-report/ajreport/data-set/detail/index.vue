<!-- 数据集详情页 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AjDataSetRespVO, AjDataSetTestRespVO } from '@/api/report/ajreport/data-set'

import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { copyDataSet, deleteDataSet, getDataSet, testDataSet } from '@/api/report/ajreport/data-set'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { AJ_DATA_SET_PERMISSION, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { createFormSchema } from '@/utils/wot'
import { AJ_CODE_PATTERN } from '@/pages-report/ajreport/utils'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const PREVIEW_ROWS = 10 // 测试预览显示的行数

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<AjDataSetRespVO>()
const testResult = ref<AjDataSetTestRespVO>()
const testing = ref(false) // 测试预览中
const deleting = ref(false)
const copyVisible = ref(false)
const copying = ref(false)
const copyData = ref({ name: '', code: '' })
const copySchema = createFormSchema({
  name: [{ required: true, message: '请输入名称' }, { max: 100, message: '不超过 100 个字符' }],
  code: [
    { required: true, message: '请输入编码' },
    { max: 50, message: '不超过 50 个字符' },
    { pattern: AJ_CODE_PATTERN, message: '英文字母、数字或下划线' },
  ],
})
const copyFormRef = ref<FormInstance>()
const queryText = computed(() => formatJsonText(detailData.value?.query))
const previewRows = computed(() => (testResult.value?.list ?? []).slice(0, PREVIEW_ROWS)) // 测试结果的展示行
/** 测试预览标题：移动端测试不传分页，后端 total 只在分页时有值，行数按实际返回的 list 计 */
const testTitle = computed(() => {
  const rows = testResult.value?.list?.length ?? 0
  return rows > PREVIEW_ROWS
    ? `测试预览（返回 ${rows} 行，显示前 ${PREVIEW_ROWS} 行）`
    : `测试预览（返回 ${rows} 行）`
})
const resultText = computed(() => testResult.value
  ? JSON.stringify(previewRows.value, null, 2)
  : formatJsonText(detailData.value?.sampleResult))

/** JSON 文本格式化显示；不是 JSON 时原样返回（如 SQL） */
function formatJsonText(text?: string) {
  if (!text) {
    return ''
  }
  try {
    const value = JSON.parse(text)
    return value && typeof value === 'object' ? JSON.stringify(value, null, 2) : text
  } catch {
    return text
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-report/ajreport/data-set/index')
}

/** 加载数据集详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  let detail: AjDataSetRespVO | null
  try {
    toast.loading('加载中...')
    detail = await getDataSet(id)
  } finally {
    toast.close()
  }
  if (!detail) {
    toast.warning('数据集不存在')
    return delay(handleBack)
  }
  detailData.value = detail
}

/** 测试预览：带编号提交已保存的查询、参数和转换，脚本未改动时不要求脚本权限 */
async function handleTest() {
  const data = detailData.value
  if (!data || testing.value) {
    return
  }
  testing.value = true
  try {
    testResult.value = await testDataSet({
      id: data.id,
      type: data.type,
      sourceCode: data.sourceCode,
      query: data.query,
      params: data.params || [],
      transforms: data.transforms || [],
    })
    toast.success('测试预览成功')
  } finally {
    testing.value = false
  }
}

/** 打开复制弹窗：新编码默认「原编码_copy」，超长时按校验提示，不截断 */
function openCopy() {
  copyData.value = { name: detailData.value?.name || '', code: `${detailData.value?.code || ''}_copy` }
  copyVisible.value = true
}

/** 提交复制 */
async function handleCopy() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  const { valid } = await copyFormRef.value.validate()
  if (!valid) {
    return
  }
  copying.value = true
  try {
    await copyDataSet({ id, ...copyData.value })
    toast.success('复制成功')
    copyVisible.value = false
    uni.$emit('report:aj:data-set:reload')
  } finally {
    copying.value = false
  }
}

/** 删除数据集 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: `是否确认删除数据集「${detailData.value!.name}」？` })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteDataSet(id)
    toast.success('删除成功')
    uni.$emit('report:aj:data-set:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  if (hasAccessByCodes([AJ_DATA_SET_PERMISSION.QUERY])) {
    getDetail()
  }
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="数据集详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view class="pb-180rpx">
      <wd-cell-group border>
        <wd-cell title="数据集名称" :value="detailData?.name" />
        <wd-cell title="数据集编码" :value="detailData?.code" />
        <wd-cell title="数据集类型">
          <dict-tag :type="DICT_TYPE.REPORT_AJ_DATA_SET_TYPE" :value="detailData?.type" />
        </wd-cell>
        <wd-cell title="数据源" :value="detailData?.sourceCode" />
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="结果缓存" :value="detailData?.cacheTime ? `${detailData.cacheTime} 秒` : '不缓存'" />
        <wd-cell title="描述" :value="detailData?.description" />
        <wd-cell title="更新时间" :value="formatDateTime(detailData?.updateTime)" />
      </wd-cell-group>

      <!-- 查询：SQL 文本或 HTTP 请求定义 -->
      <view class="mx-24rpx mb-12rpx mt-32rpx text-28rpx text-[#333] font-bold">
        {{ detailData?.type === 'http' ? '请求定义' : '查询 SQL' }}
      </view>
      <view class="mx-24rpx rounded-12rpx bg-white p-24rpx">
        <text class="break-all text-24rpx text-[#333] leading-40rpx" user-select>{{ queryText }}</text>
      </view>

      <!-- 查询参数 -->
      <view class="mx-24rpx mb-12rpx mt-32rpx text-28rpx text-[#333] font-bold">
        查询参数（{{ detailData?.params?.length || 0 }}）
      </view>
      <wd-cell-group border>
        <wd-cell
          v-for="param in detailData?.params || []"
          :key="param.name"
          :title="param.name"
          :label="param.description || undefined"
          :value="`${param.required ? '必填，' : ''}示例值：${param.sampleValue ?? ''}`"
        />
        <wd-cell v-if="!detailData?.params?.length" title="无查询参数" />
      </wd-cell-group>

      <!-- 数据转换：脚本内容在电脑端查看、编辑 -->
      <view class="mx-24rpx mb-12rpx mt-32rpx text-28rpx text-[#333] font-bold">
        数据转换（{{ detailData?.transforms?.length || 0 }}）
      </view>
      <wd-cell-group border>
        <wd-cell
          v-for="(transform, index) in detailData?.transforms || []"
          :key="index"
          :title="`第 ${index + 1} 步`"
          :value="transform.stage === 'before' ? '前置处理' : '后置转换'"
        >
          <template #label>
            <dict-tag :type="DICT_TYPE.REPORT_AJ_DATA_SET_TRANSFORM_TYPE" :value="transform.type" />
          </template>
        </wd-cell>
        <wd-cell v-if="!detailData?.transforms?.length" title="无数据转换" />
      </wd-cell-group>

      <!-- 结果：测试预览结果，没有时为保存的结果样例 -->
      <view class="mx-24rpx mb-12rpx mt-32rpx text-28rpx text-[#333] font-bold">
        {{ testResult ? testTitle : '结果样例' }}
      </view>
      <view class="mx-24rpx rounded-12rpx bg-white p-24rpx">
        <text class="break-all text-24rpx text-[#333] leading-40rpx" user-select>{{ resultText }}</text>
      </view>
      <view class="px-32rpx py-16rpx text-24rpx text-[#999] leading-40rpx">
        测试预览按已保存的查询、参数示例值和数据转换取数，不保存结果。编辑 SQL、参数和脚本请在电脑端管理后台操作。
      </view>
    </view>

    <!-- 底部操作按钮 -->
    <view
      v-if="
        hasAccessByCodes([AJ_DATA_SET_PERMISSION.CREATE, AJ_DATA_SET_PERMISSION.UPDATE])
          || hasAccessByCodes([AJ_DATA_SET_PERMISSION.COPY])
          || hasAccessByCodes([AJ_DATA_SET_PERMISSION.DELETE])
      "
      class="yd-detail-footer"
    >
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes([AJ_DATA_SET_PERMISSION.CREATE, AJ_DATA_SET_PERMISSION.UPDATE])"
          class="flex-1"
          type="primary"
          :loading="testing"
          :disabled="!detailData"
          @click="handleTest"
        >
          测试预览
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes([AJ_DATA_SET_PERMISSION.COPY])"
          class="flex-1"
          type="warning"
          :disabled="!detailData"
          @click="openCopy"
        >
          复制
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes([AJ_DATA_SET_PERMISSION.DELETE])"
          class="flex-1"
          type="danger"
          :loading="deleting"
          :disabled="!detailData"
          @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>

    <!-- 复制弹窗 -->
    <wd-popup v-model="copyVisible" position="bottom" custom-style="border-radius: 24rpx 24rpx 0 0;">
      <view class="p-32rpx">
        <view class="mb-24rpx flex items-center justify-between">
          <text class="text-32rpx text-[#333] font-semibold">复制数据集</text>
          <wd-icon name="close" size="20px" @click="copyVisible = false" />
        </view>
        <wd-form ref="copyFormRef" :model="copyData" :schema="copySchema">
          <wd-form-item title="新名称" title-width="160rpx" prop="name">
            <wd-input v-model="copyData.name" clearable placeholder="请输入名称" />
          </wd-form-item>
          <wd-form-item title="新编码" title-width="160rpx" prop="code">
            <wd-input v-model="copyData.code" clearable placeholder="请输入编码" />
          </wd-form-item>
        </wd-form>
        <view class="mt-16rpx text-24rpx text-[#999]">
          连同查询参数、数据转换一起复制；含脚本时另需脚本权限
        </view>
        <view class="mt-32rpx">
          <wd-button type="primary" block :loading="copying" @click="handleCopy">
            确定
          </wd-button>
        </view>
      </view>
    </wd-popup>
  </view>
</template>
