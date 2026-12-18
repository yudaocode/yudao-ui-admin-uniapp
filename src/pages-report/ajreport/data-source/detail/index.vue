<!-- 数据源详情页 -->
<script lang="ts" setup>
import type { AjDataSourceRespVO, AjDataSourceTypeRespVO } from '@/api/report/ajreport/data-source'

import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteDataSource, getDataSource, getDataSourceTypeList } from '@/api/report/ajreport/data-source'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { AJ_DATA_SOURCE_INPUT_TYPE, AJ_DATA_SOURCE_PERMISSION, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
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

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<AjDataSourceRespVO>()
const types = ref<AjDataSourceTypeRespVO[]>([]) // 数据源类型的连接字段
const deleting = ref(false)
const configFields = computed(() => {
  let config: Record<string, any> = {}
  try {
    config = detailData.value?.config ? JSON.parse(detailData.value.config) : {}
  } catch {
    return [{ name: 'config', label: '连接配置', value: '无法解析', secret: true }]
  }
  const fields = types.value.find(item => item.type === detailData.value?.type)?.fields || []
  const known = new Set(fields.map(field => field.name))
  const list = fields.map(field => ({
    name: field.name,
    label: field.label,
    value: field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.PASSWORD ? '已保存，不回显' : toText(config[field.name]),
    secret: field.inputType === AJ_DATA_SOURCE_INPUT_TYPE.PASSWORD,
  }))
  for (const [name, value] of Object.entries(config)) {
    if (known.has(name)) {
      continue
    }
    if (name === 'auth') { // 第三方鉴权：只显示是否开启，请求头、请求体放凭据，服务端已置空
      list.push({ name, label: '第三方鉴权', value: value?.enabled ? '已开启（凭据不回显）' : '未开启', secret: true })
      continue
    }
    list.push({ name, label: name, value: toText(value), secret: false })
  }
  return list
}) // 连接项：类型定义的字段在前，未定义的键按原名补在后面

/** 配置值转成显示文本 */
function toText(value: any) {
  if (value == null || value === '') {
    return ''
  }
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-report/ajreport/data-source/index')
}

/** 加载数据源详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    toast.loading('加载中...')
    const [detail, typeList] = await Promise.all([getDataSource(id), getDataSourceTypeList()])
    types.value = typeList || []
    if (!detail) {
      toast.show('数据源不存在')
      delay(handleBack)
      return
    }
    detailData.value = detail
  } finally {
    toast.close()
  }
}

/** 删除数据源 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: `是否确认删除数据源「${detailData.value!.name}」？` })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteDataSource(id)
    toast.success('删除成功')
    uni.$emit('report:aj:data-source:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  if (hasAccessByCodes([AJ_DATA_SOURCE_PERMISSION.QUERY])) {
    getDetail()
  }
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="数据源详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="数据源名称" :value="detailData?.name" />
        <wd-cell title="数据源编码" :value="detailData?.code" />
        <wd-cell title="数据源类型">
          <dict-tag :type="DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE" :value="detailData?.type" />
        </wd-cell>
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="描述" :value="detailData?.description" />
        <wd-cell title="更新时间" :value="formatDateTime(detailData?.updateTime)" />
      </wd-cell-group>

      <!-- 连接配置：按类型的表单字段显示；口令、鉴权凭据服务端不回显 -->
      <view class="mx-24rpx mb-12rpx mt-32rpx text-28rpx text-[#333] font-bold">
        连接配置
      </view>
      <wd-cell-group border>
        <wd-cell v-for="field in configFields" :key="field.name" :title="field.label" title-width="200rpx">
          <text class="break-all text-26rpx" :class="field.secret ? 'text-[#999]' : 'text-[#333]'">{{ field.value }}</text>
        </wd-cell>
        <wd-cell v-if="configFields.length === 0" title="连接项" />
      </wd-cell-group>
      <view class="px-32rpx py-16rpx text-24rpx text-[#999] leading-40rpx">
        已保存的口令、鉴权凭据不回显。新增、修改连接配置及测试连接需要重新输入凭据，请在电脑端管理后台操作。
      </view>
    </view>

    <!-- 底部操作按钮：详情需查询权限才能加载，加载成功后才给删除 -->
    <view v-if="detailData && hasAccessByCodes([AJ_DATA_SOURCE_PERMISSION.DELETE])" class="yd-detail-footer">
      <wd-button type="danger" block :loading="deleting" :disabled="!detailData" @click="handleDelete">
        删除
      </wd-button>
    </view>
  </view>
</template>
