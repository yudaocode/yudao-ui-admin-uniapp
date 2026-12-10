<!-- 编码规则详情页 -->
<script lang="ts" setup>
import type { MesMdAutoCodeRuleRespVO } from '@/api/mes/md/auto-code/rule'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'

import { deleteAutoCodeRule, getAutoCodeRule } from '@/api/mes/md/auto-code/rule'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import AutoCodePartList from './modules/auto-code-part-list.vue'

const props = defineProps<{
  id?: number | string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<MesMdAutoCodeRuleRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/md/autocode/index')
}

/** 加载编码规则详情 */
async function getDetail() {
  if (!props.id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getAutoCodeRule(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑编码规则 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({
    url: `/pages-mes/md/autocode/form/index?id=${props.id}`,
  })
}

/** 删除编码规则 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除编码规则「${detailData.value?.code || props.id}」吗？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteAutoCodeRule(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:md:autocode:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="MES 编码规则详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view class="pb-160rpx">
      <wd-cell-group border>
        <wd-cell title="规则编码" :value="detailData?.code || '-'" />
        <wd-cell title="规则名称" :value="detailData?.name || '-'" />
        <wd-cell title="规则描述" :value="detailData?.description || '-'" />
        <wd-cell title="最大长度" :value="detailData?.maxLength != null ? String(detailData.maxLength) : '-'" />
        <wd-cell title="是否补齐">
          <dict-tag
            v-if="detailData?.padded !== undefined"
            :type="DICT_TYPE.INFRA_BOOLEAN_STRING"
            :value="detailData.padded"
          />
          <text v-else>-</text>
        </wd-cell>
        <template v-if="detailData?.padded">
          <wd-cell title="补齐字符" :value="detailData.paddedChar || '-'" />
          <wd-cell title="补齐方式">
            <dict-tag
              v-if="detailData.paddedMethod != null"
              :type="DICT_TYPE.MES_MD_AUTO_CODE_PADDED_METHOD"
              :value="detailData.paddedMethod"
            />
            <text v-else>-</text>
          </wd-cell>
        </template>
        <wd-cell title="状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>

      <!-- 编码规则组成部分 -->
      <AutoCodePartList v-if="detailData?.id" :rule-id="detailData.id" />
    </view>

    <!-- 底部操作 -->
    <view
      v-if="hasAccessByCodes(['mes:auto-code-rule:update']) || hasAccessByCodes(['mes:auto-code-rule:delete'])"
      class="yd-detail-footer"
    >
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['mes:auto-code-rule:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['mes:auto-code-rule:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
