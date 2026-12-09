<!-- 学生详情页 -->
<script lang="ts" setup>
import type { Demo03Course, Demo03Grade, Demo03StudentNormalRespVO } from '@/api/infra/demo/demo03/normal'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'

import {
  deleteDemo03Student,
  getDemo03CourseListByStudentId,
  getDemo03GradeByStudentId,
  getDemo03Student,
} from '@/api/infra/demo/demo03/normal'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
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
const dialog = useDialog()
const toast = useToast()
const detailData = ref<Demo03StudentNormalRespVO>() // 详情数据
const courses = ref<Demo03Course[]>([]) // 学生课程
const grade = ref<Demo03Grade | null>(null) // 学生班级
const deleting = ref(false) // 删除中

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/demo/demo03-normal/index')
}

/** 加载学生详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) return
  try {
    toast.loading('加载中...')
    const [student, courseList, gradeData] = await Promise.all([
      getDemo03Student(id),
      getDemo03CourseListByStudentId(id),
      getDemo03GradeByStudentId(id),
    ])
    detailData.value = student
    courses.value = courseList
    grade.value = gradeData
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑学生 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) return
  uni.navigateTo({
    url: `/pages-infra/demo/demo03-normal/form/index?id=${id}`,
  })
}

/** 删除学生 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) return
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该学生吗？' })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteDemo03Student(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('infra:demo03-normal:reload')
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
      title="学生详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <view class="pb-160rpx">
      <!-- 主表 -->
      <wd-cell-group border title="学生信息">
        <wd-cell title="名字" :value="detailData?.name" />
        <wd-cell title="性别">
          <dict-tag :type="DICT_TYPE.SYSTEM_USER_SEX" :value="detailData?.sex" />
        </wd-cell>
        <wd-cell title="出生日期" :value="formatDate(detailData?.birthday)" />
        <wd-cell title="简介" :value="detailData?.description" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>

      <!-- 子表：学生课程 -->
      <view class="mt-20rpx px-24rpx py-16rpx text-28rpx text-[#999]">
        学生课程（{{ courses.length }}）
      </view>
      <view class="px-24rpx">
        <view v-if="!courses.length" class="rounded-12rpx bg-white py-40rpx text-center text-26rpx text-[#999]">
          暂无课程
        </view>
        <view
          v-for="course in courses"
          :key="course.id"
          class="mb-16rpx flex items-center justify-between rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <text class="min-w-0 flex-1 truncate text-30rpx text-[#333]">{{ course.name }}</text>
          <text class="ml-16rpx shrink-0 text-28rpx text-[#1677ff]">{{ course.score }} 分</text>
        </view>
      </view>

      <!-- 子表：学生班级 -->
      <view class="mt-20rpx px-24rpx py-16rpx text-28rpx text-[#999]">
        学生班级
      </view>
      <view class="px-24rpx">
        <view class="rounded-12rpx bg-white p-24rpx shadow-sm">
          <view v-if="grade" class="text-30rpx text-[#333]">
            {{ grade.name }}
            <text class="ml-16rpx text-26rpx text-[#999]">班主任：{{ grade.teacher }}</text>
          </view>
          <view v-else class="text-center text-26rpx text-[#999]">
            暂无班级
          </view>
        </view>
      </view>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['infra:demo03-student:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['infra:demo03-student:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
