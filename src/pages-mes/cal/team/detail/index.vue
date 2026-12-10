<!-- 班组详情页 -->
<script lang="ts" setup>
import type { MesCalTeamRespVO } from '@/api/mes/cal/team'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref, watch } from 'vue'

import { deleteTeam, getTeam } from '@/api/mes/cal/team'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import TeamMemberList from '../components/team-member-list.vue'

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
const detailData = ref<MesCalTeamRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/cal/team/index')
}

/** 加载班组详情 */
async function getDetail() {
  if (!props.id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getTeam(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑班组 */
function handleEdit() {
  if (!props.id) return
  uni.navigateTo({ url: `/pages-mes/cal/team/form/index?id=${props.id}` })
}

/** 删除班组 */
async function handleDelete() {
  if (!props.id) return
  try {
    await dialog.confirm({
      title: '删除确认',
      msg: `确定要删除「${detailData.value?.name || detailData.value?.code || props.id}」班组吗？删除后会级联清理班组成员和排班记录。`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteTeam(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:cal:team:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(() => {
  getDetail()
})

/** 监听班组编号变化 */
watch(() => props.id, () => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar title="班组详情" left-arrow placeholder safe-area-inset-top fixed @click-left="handleBack" />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="班组编码" :value="detailData?.code || '-'" />
        <wd-cell title="班组名称" :value="detailData?.name || '-'" />
        <wd-cell title="班组类型">
          <dict-tag
            v-if="detailData?.calendarType != null"
            :type="DICT_TYPE.MES_CAL_CALENDAR_TYPE"
            :value="detailData.calendarType"
          />
          <text v-else>
            -
          </text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>

      <TeamMemberList v-if="props.id" :team-id="parseId(props.id) as number" />
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['mes:cal-team:update'])"
          class="flex-1"
          type="warning"
          @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['mes:cal-team:delete'])"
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
