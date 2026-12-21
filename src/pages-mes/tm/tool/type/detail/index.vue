<!-- 工具类型详情页 -->
<script lang="ts" setup>
import type { MesTmToolTypeRespVO } from '@/api/mes/tm/tool/type'

import { onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteToolType, getToolType } from '@/api/mes/tm/tool/type'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesMaintenTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{ id?: number | string }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<MesTmToolTypeRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/tm/tool/type/index')
}

/** 加载工具类型详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getToolType(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑工具类型 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-mes/tm/tool/type/form/index?id=${id}` })
}

/** 格式化保养周期 */
function formatMaintenPeriod(data?: MesTmToolTypeRespVO) {
  if (!data?.codeFlag || data.maintenPeriod == null) {
    return ''
  }
  if (data.maintenType === MesMaintenTypeEnum.REGULAR) {
    return `${data.maintenPeriod} 天`
  }
  if (data.maintenType === MesMaintenTypeEnum.USAGE) {
    return `${data.maintenPeriod} 次`
  }
  return ''
}

/** 删除工具类型 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该工具类型吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteToolType(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:tm:tool-type:reload')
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
    <wd-navbar title="工具类型详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="类型编码" :value="detailData?.code" />
        <wd-cell title="类型名称" :value="detailData?.name" />
        <wd-cell title="编码管理">
          <dict-tag v-if="detailData" :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="detailData.codeFlag" />
        </wd-cell>
        <wd-cell title="保养维护类型">
          <dict-tag v-if="detailData?.codeFlag && detailData?.maintenType != null" :type="DICT_TYPE.MES_TM_MAINTEN_TYPE" :value="detailData.maintenType" />
        </wd-cell>
        <wd-cell title="保养周期" :value="formatMaintenPeriod(detailData)" />
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['mes:tm-tool-type:update']) || hasAccessByCodes(['mes:tm-tool-type:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['mes:tm-tool-type:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['mes:tm-tool-type:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
