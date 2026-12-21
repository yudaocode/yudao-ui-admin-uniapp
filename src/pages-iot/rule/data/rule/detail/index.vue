<!-- 数据流转规则详情页 -->
<script lang="ts" setup>
import type { IotDataRuleRespVO } from '@/api/iot/rule/data/rule'

import { onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteDataRule, getDataRule } from '@/api/iot/rule/data/rule'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<IotDataRuleRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-iot/rule/data/rule/index')
}

/** 加载数据流转规则详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  detailData.value = await getDataRule(props.id)
}

/** 编辑数据流转规则 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-iot/rule/data/rule/form/index?id=${id}` })
}

/** 删除数据流转规则 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该数据规则吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteDataRule(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('iot:data-rule:reload')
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
    <wd-navbar title="数据规则详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="规则编号" :value="detailData?.id" />
        <wd-cell title="规则名称" :value="detailData?.name" />
        <wd-cell title="规则状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="数据源" :value="`${String(detailData?.sourceConfigs?.length || 0)} 个`" />
        <wd-cell title="数据目的" :value="`${String(detailData?.sinkIds?.length || 0)} 个`" />
        <wd-cell title="规则描述" :value="detailData?.description" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['iot:data-rule:update'])"
          class="flex-1"
          type="warning"
          @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['iot:data-rule:delete'])"
          class="flex-1"
          type="danger"
          :loading="deleting"
          @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
