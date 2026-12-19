<!-- 学生详情页 -->
<script lang="ts" setup>
import type { Demo03Course, Demo03Grade, Demo03StudentErpRespVO } from '@/api/infra/demo/demo03/erp'

import { onShow } from '@dcloudio/uni-app'
import { nextTick, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  deleteDemo03Course,
  deleteDemo03Grade,
  deleteDemo03Student,
  getDemo03CoursePage,
  getDemo03GradePage,
  getDemo03Student,
} from '@/api/infra/demo/demo03/erp'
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
const detailData = ref<Demo03StudentErpRespVO>()
const courses = ref<Demo03Course[]>([])
const courseTotal = ref(0)
const coursePagingRef = ref<ZPagingRef<Demo03Course>>()
const grades = ref<Demo03Grade[]>([])
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/demo/demo03-erp/index')
}

/** 加载学生详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    nextTick(handleCourseRefresh)
    const [student] = await Promise.all([getDemo03Student(id), handleGradeRefresh()])
    detailData.value = student
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 加载课程分页数据 */
async function queryCourseList(pageNo: number, pageSize: number) {
  const id = parseId(props.id)
  if (!id) {
    courseTotal.value = 0
    coursePagingRef.value?.completeByTotal([], 0)
    return
  }
  try {
    const data = await getDemo03CoursePage({ studentId: id, pageNo, pageSize })
    courseTotal.value = data.total
    coursePagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    coursePagingRef.value?.complete(false)
  }
}

/** 刷新课程 */
function handleCourseRefresh() {
  coursePagingRef.value?.reload()
}

/** 刷新班级 */
async function handleGradeRefresh() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  const data = await getDemo03GradePage({ studentId: id, pageNo: 1, pageSize: 1 })
  grades.value = data.list
}

/** 新增或编辑课程 */
function handleCourseForm(course?: Demo03Course) {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  const idParam = course?.id ? `&id=${course.id}` : ''
  uni.navigateTo({ url: `/pages-infra/demo/demo03-erp/course/form/index?studentId=${id}${idParam}` })
}

/** 删除课程 */
async function handleCourseDelete(course: Demo03Course) {
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该课程吗？' })
  } catch {
    return
  }
  // 发起删除
  await deleteDemo03Course(course.id!)
  toast.success('删除成功')
  // 刷新子表
  handleCourseRefresh()
}

/** 新增或编辑班级 */
function handleGradeForm(grade?: Demo03Grade) {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  const idParam = grade?.id ? `&id=${grade.id}` : ''
  uni.navigateTo({ url: `/pages-infra/demo/demo03-erp/grade/form/index?studentId=${id}${idParam}` })
}

/** 删除班级 */
async function handleGradeDelete(grade: Demo03Grade) {
  try {
    await dialog.confirm({ title: '提示', msg: '确定要删除该班级吗？' })
  } catch {
    return
  }
  // 发起删除
  await deleteDemo03Grade(grade.id!)
  toast.success('删除成功')
  // 刷新子表
  await handleGradeRefresh()
}

/** 编辑学生 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-infra/demo/demo03-erp/form/index?id=${id}`,
  })
}

/** 删除学生 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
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
    uni.$emit('infra:demo03-erp:reload')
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

      <!-- 子表：学生课程（独立 CRUD） -->
      <view class="mt-20rpx flex items-center justify-between px-24rpx py-16rpx">
        <text class="text-28rpx text-[#333] font-semibold">学生课程（{{ courseTotal }}）</text>
        <wd-button
          v-if="hasAccessByCodes(['infra:demo03-student:create'])"
          size="small" type="primary" variant="plain" @click="handleCourseForm()"
        >
          添加课程
        </wd-button>
      </view>
      <view class="px-24rpx">
        <z-paging
          ref="coursePagingRef"
          v-model="courses"
          :fixed="false"
          :auto="false"
          height="640rpx"
          :default-page-size="10"
          :refresher-enabled="false"
          :inside-more="true"
          :to-bottom-loading-more-enabled="false"
          loading-more-default-text="点击加载更多"
          loading-more-no-more-text="没有更多课程了"
          empty-view-text="暂无课程"
          @query="queryCourseList"
        >
          <view
            v-for="course in courses"
            :key="course.id"
            class="mb-16rpx flex items-center gap-16rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          >
            <view class="min-w-0 flex-1">
              <text class="text-30rpx text-[#333]">{{ course.name }}</text>
              <text class="ml-16rpx text-26rpx text-[#1677ff]">{{ course.score }} 分</text>
            </view>
            <wd-button
              v-if="hasAccessByCodes(['infra:demo03-student:update'])"
              size="small" variant="plain" @click="handleCourseForm(course)"
            >
              编辑
            </wd-button>
            <wd-button
              v-if="hasAccessByCodes(['infra:demo03-student:delete'])"
              size="small" type="danger" variant="plain" @click="handleCourseDelete(course)"
            >
              删除
            </wd-button>
          </view>
        </z-paging>
      </view>

      <!-- 子表：学生班级（独立 CRUD） -->
      <view class="mt-20rpx flex items-center justify-between px-24rpx py-16rpx">
        <text class="text-28rpx text-[#333] font-semibold">学生班级（{{ grades.length }}）</text>
        <wd-button
          v-if="grades.length === 0 && hasAccessByCodes(['infra:demo03-student:create'])"
          size="small" type="primary" variant="plain" @click="handleGradeForm()"
        >
          添加班级
        </wd-button>
      </view>
      <view class="px-24rpx">
        <view v-if="!grades.length" class="rounded-12rpx bg-white py-40rpx text-center text-26rpx text-[#999]">
          暂无班级
        </view>
        <view
          v-for="item in grades"
          :key="item.id"
          class="mb-16rpx flex items-center gap-16rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="min-w-0 flex-1">
            <text class="text-30rpx text-[#333]">{{ item.name }}</text>
            <text class="ml-16rpx text-26rpx text-[#999]">班主任：{{ item.teacher }}</text>
          </view>
          <wd-button
            v-if="hasAccessByCodes(['infra:demo03-student:update'])"
            size="small" variant="plain" @click="handleGradeForm(item)"
          >
            编辑
          </wd-button>
          <wd-button
            v-if="hasAccessByCodes(['infra:demo03-student:delete'])"
            size="small" type="danger" variant="plain" @click="handleGradeDelete(item)"
          >
            删除
          </wd-button>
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
