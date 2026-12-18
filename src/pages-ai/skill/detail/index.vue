<!-- 技能详情页 -->
<script lang="ts" setup>
import type { AiSkillRespVO } from '@/api/ai/skill'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteSkillMy, getSkill } from '@/api/ai/skill'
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
const detailData = ref<AiSkillRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/skill/index')
}

/** 加载技能详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getSkill(id)
  } finally {
    toast.close()
  }
}

/** 文件管理：能否修改以后端校验为准 */
function handleFile() {
  uni.navigateTo({ url: `/pages-ai/skill/file/index?skillId=${props.id}&from=config` })
}

/** 编辑技能 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-ai/skill/form/index?id=${id}` })
}

/** 删除技能 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  // 被 Agent 引用时，提示受影响的 Agent
  const agentNames = detailData.value?.agentNames
  const agentTip = agentNames?.length ? `被 Agent【${agentNames.join('、')}】引用，` : ''
  try {
    await dialog.confirm({
      title: '提示',
      msg: `${agentTip}删除技能将同时删除其全部文件，是否确认删除？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteSkillMy(id)
    toast.success('删除成功')
    uni.$emit('ai1:skill:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai1:skill:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:skill:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container pb-160rpx">
    <!-- 导航栏 -->
    <wd-navbar
      title="技能详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="技能名称" :value="detailData?.name" />
        <wd-cell title="技能简介" :value="detailData?.description" />
        <wd-cell title="版本" :value="detailData?.version" />
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="文件数" :value="detailData?.fileCount" />
        <wd-cell title="引用 Agent" :value="detailData?.agentNames?.join('、')" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
        <wd-cell title="更新时间" :value="formatDateTime(detailData?.updateTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="primary" @click="handleFile">
          文件管理
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['ai1:skill:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['ai1:skill:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
