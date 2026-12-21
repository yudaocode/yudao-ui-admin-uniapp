<!-- 节假日详情页 -->
<script lang="ts" setup>
import type { HrmAttendanceHolidayRespVO } from '@/api/hrm/attendance/holiday'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteAttendanceHoliday, getAttendanceHoliday } from '@/api/hrm/attendance/holiday'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, HrmAttendanceHolidayType } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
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
const detailData = ref<HrmAttendanceHolidayRespVO>({
  type: HrmAttendanceHolidayType.REST,
})
const deleting = ref(false) // 删除中
const hasFooter = computed(() => hasAccessByCodes([
  'hrm:attendance:holiday:update',
  'hrm:attendance:holiday:delete',
])) // 底部操作区

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-hrm/attendance/config/holiday/index')
}

/** 加载详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  detailData.value = await getAttendanceHoliday(props.id)
}

/** 编辑 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-hrm/attendance/config/holiday/form/index?id=${id}`,
  })
}

/** 删除 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认删除节假日「${formatDate(detailData.value.date)}」吗？`,
    })
  } catch {
    return
  }

  deleting.value = true
  try {
    await deleteAttendanceHoliday(id)
    toast.success('删除成功')
    uni.$emit('hrm:attendance:holiday:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('hrm:attendance:holiday:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('hrm:attendance:holiday:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="节假日详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view class="pb-160rpx">
      <wd-cell-group border>
        <wd-cell title="编号" :value="detailData.id" />
        <wd-cell title="日期" :value="formatDate(detailData.date)" />
        <wd-cell title="日期类型">
          <dict-tag
            :type="DICT_TYPE.HRM_ATTENDANCE_HOLIDAY_TYPE"
            :value="detailData.type"
          />
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view v-if="hasFooter" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['hrm:attendance:holiday:update'])"
          class="flex-1"
          type="warning"
          @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['hrm:attendance:holiday:delete'])"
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
