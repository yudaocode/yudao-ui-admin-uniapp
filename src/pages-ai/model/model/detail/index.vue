<!-- 模型详情页 -->
<script lang="ts" setup>
import type { AiModelRespVO } from '@/api/ai/model/model'
import type { AiModelProviderRespVO } from '@/api/ai/model/provider'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteModel, getModel, testModel } from '@/api/ai/model/model'
import { getSimpleModelProviderList } from '@/api/ai/model/provider'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { AiModelTypeEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime, formatMsDuration } from '@/utils/date'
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
const detailData = ref<AiModelRespVO>()
const deleting = ref(false)
const testing = ref(false) // 验证状态
const providerList = ref<AiModelProviderRespVO[]>([])
const providerName = computed(() => providerList.value.find(item => item.id === detailData.value?.providerId)?.name)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/model/model/index')
}

/** 加载模型详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getModel(id)
  } finally {
    toast.close()
  }
}

/** 格式化思考档位 */
function formatReasoningLevels(data?: AiModelRespVO) {
  return data?.reasoningConfig?.levels?.map(item => item.level).join(' / ')
}

/** 验证模型：按类型实际调用一次，展示根因 */
async function handleTest() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  testing.value = true
  try {
    const result = await testModel(id)
    const detail = `${result.message}${result.elapsedMs != null ? `（${formatMsDuration(result.elapsedMs)}）` : ''}`
    if (result.success) {
      toast.success(detail)
    } else {
      dialog.alert({ title: '验证失败', msg: detail })
    }
  } finally {
    testing.value = false
  }
}

/** 编辑模型 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-ai/model/model/form/index?id=${id}`,
  })
}

/** 删除模型 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除模型【${detailData.value?.name ?? ''}】吗？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteModel(id)
    toast.success('删除成功')
    uni.$emit('ai1:model:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:model:reload', getDetail)
  getDetail()
  getSimpleModelProviderList().then((data) => {
    providerList.value = data
  })
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:model:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="模型详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="模型名字" :value="detailData?.name" />
        <wd-cell title="模型标识" :value="detailData?.model" />
        <wd-cell title="模型简介" :value="detailData?.description" />
        <wd-cell title="模型图标">
          <wd-img v-if="detailData?.iconUrl" :src="detailData.iconUrl" width="80rpx" height="80rpx" radius="12rpx" mode="aspectFill" enable-preview />
        </wd-cell>
        <wd-cell title="模型平台">
          <dict-tag v-if="detailData?.platform" :type="DICT_TYPE.AI_PLATFORM" :value="detailData.platform" />
        </wd-cell>
        <wd-cell title="模型类型">
          <dict-tag :type="DICT_TYPE.AI_MODEL_TYPE" :value="detailData?.type" />
        </wd-cell>
        <wd-cell title="模型供应商" :value="providerName" />
        <wd-cell title="排序" :value="detailData?.sort" />
        <template v-if="detailData?.type === AiModelTypeEnum.CHAT">
          <wd-cell title="温度参数" :value="detailData.temperature" />
          <wd-cell title="Top-P" :value="detailData.topP" />
          <wd-cell title="Top-K" :value="detailData.topK" />
          <wd-cell title="上下文窗口" :value="detailData.contextTokens" />
          <wd-cell title="输出 Token 上限" :value="detailData.maxOutputTokens" />
          <wd-cell title="输入能力" :value="detailData.inputModalities?.join(', ')" />
          <wd-cell title="思考档位" :value="formatReasoningLevels(detailData) || '未配置'" />
          <wd-cell v-if="detailData.reasoningConfig?.defaultLevel" title="默认档位" :value="detailData.reasoningConfig.defaultLevel" />
        </template>
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['ai1:model:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['ai1:model:update'])" class="flex-1" type="primary" :loading="testing" @click="handleTest">
          验证
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['ai1:model:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
