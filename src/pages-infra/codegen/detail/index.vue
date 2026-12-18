<!-- 代码生成详情页 -->
<script lang="ts" setup>
import type { CodegenDetailRespVO } from '@/api/infra/codegen'

import { onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteCodegenTable, getCodegenDetail, syncCodegenFromDB } from '@/api/infra/codegen'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: string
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
const detailData = ref<CodegenDetailRespVO>() // 详情数据：表定义和字段定义
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/codegen/index')
}

/** 加载代码生成详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getCodegenDetail(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑表信息 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-infra/codegen/form/index?id=${id}` })
}

/** 编辑字段配置 */
function handleColumns() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-infra/codegen/columns/index?id=${id}` })
}

/** 预览生成代码 */
function handlePreview() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-infra/codegen/preview/index?id=${id}` })
}

/** 同步数据库的表和字段定义 */
async function handleSync() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要根据数据库表同步字段定义吗？' })
  } catch {
    return
  }
  try {
    // 发起同步
    await syncCodegenFromDB(id)
    await getDetail()
    toast.success('同步成功')
    uni.$emit('infra:codegen:reload')
  } catch {
    toast.close()
  }
}

/** 删除代码生成 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该代码生成配置吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteCodegenTable(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('infra:codegen:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="代码生成详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <!-- 基本信息 -->
      <wd-cell-group border title="基本信息">
        <wd-cell title="表名称" :value="detailData?.table?.tableName" />
        <wd-cell title="表描述" :value="detailData?.table?.tableComment" />
        <wd-cell title="实体类名" :value="detailData?.table?.className" />
        <wd-cell title="类描述" :value="detailData?.table?.classComment" />
        <wd-cell title="模块名" :value="detailData?.table?.moduleName" />
        <wd-cell title="业务名" :value="detailData?.table?.businessName" />
        <wd-cell title="作者" :value="detailData?.table?.author" />
        <wd-cell title="模板类型">
          <dict-tag :type="DICT_TYPE.INFRA_CODEGEN_TEMPLATE_TYPE" :value="detailData?.table?.templateType" />
        </wd-cell>
        <wd-cell title="生成场景">
          <dict-tag :type="DICT_TYPE.INFRA_CODEGEN_SCENE" :value="detailData?.table?.scene" />
        </wd-cell>
        <wd-cell title="前端类型">
          <dict-tag :type="DICT_TYPE.INFRA_CODEGEN_FRONT_TYPE" :value="detailData?.table?.frontType" />
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.table?.remark" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.table?.createTime)" />
      </wd-cell-group>

      <!-- 字段定义 -->
      <view class="mt-20rpx flex items-center justify-between px-24rpx py-16rpx">
        <text class="text-28rpx text-[#999]">字段定义（{{ detailData?.columns.length ?? 0 }}）</text>
        <text
          v-if="hasAccessByCodes(['infra:codegen:update'])"
          class="text-26rpx text-[#1677ff]"
          @click="handleColumns"
        >
          编辑字段
        </text>
      </view>
      <view class="px-24rpx pb-24rpx">
        <view
          v-for="col in detailData?.columns"
          :key="col.id"
          class="mb-20rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
        >
          <view class="p-24rpx">
            <view class="mb-12rpx flex items-center justify-between">
              <view class="min-w-0 flex-1 truncate text-30rpx text-[#333] font-semibold">
                {{ col.javaField }}
                <text class="ml-8rpx text-24rpx text-[#999] font-normal">{{ col.columnName }}</text>
              </view>
              <wd-tag v-if="col.primaryKey" custom-class="ml-16rpx shrink-0" type="warning" plain>
                主键
              </wd-tag>
            </view>
            <view v-if="col.columnComment" class="mb-12rpx text-26rpx text-[#666]">
              {{ col.columnComment }}
            </view>
            <view class="mb-8rpx flex items-center text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">Java 类型：</text>
              <text class="min-w-0 flex-1 truncate">{{ col.javaType }}</text>
              <text class="mx-8rpx shrink-0 text-[#999]">DB：</text>
              <text class="shrink-0">{{ col.dataType }}</text>
            </view>
            <view v-if="col.dictType" class="mb-8rpx flex items-center text-26rpx text-[#666]">
              <text class="mr-8rpx shrink-0 text-[#999]">字典：</text>
              <text class="min-w-0 flex-1 truncate">{{ col.dictType }}</text>
            </view>
            <view class="mt-12rpx flex flex-wrap gap-12rpx">
              <wd-tag v-if="col.createOperation" custom-class="!mr-0" type="primary" plain>
                新增
              </wd-tag>
              <wd-tag v-if="col.updateOperation" custom-class="!mr-0" type="primary" plain>
                修改
              </wd-tag>
              <wd-tag v-if="col.listOperationResult" custom-class="!mr-0" type="primary" plain>
                列表
              </wd-tag>
              <wd-tag v-if="col.listOperation" custom-class="!mr-0" type="primary" plain>
                查询
              </wd-tag>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['infra:codegen:preview'])"
          class="flex-1" variant="plain" @click="handlePreview"
        >
          预览
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['infra:codegen:update'])"
          class="flex-1" type="success" variant="plain" @click="handleSync"
        >
          同步
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['infra:codegen:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['infra:codegen:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
