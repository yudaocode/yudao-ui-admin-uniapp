<!-- 学生新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { Demo03Course, Demo03Grade, Demo03StudentNormalSaveReqVO } from '@/api/infra/demo/demo03/normal'

import { computed, onMounted, reactive, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  createDemo03Student,
  getDemo03CourseListByStudentId,
  getDemo03GradeByStudentId,
  getDemo03Student,
  updateDemo03Student,
} from '@/api/infra/demo/demo03/normal'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}学生`)
const formData = ref<Partial<Demo03StudentNormalSaveReqVO>>({
  id: undefined,
  name: '',
  sex: undefined,
  birthday: undefined,
  description: '',
})
const formLoading = ref(false)
const pickerVisible = reactive({ birthday: false })
const courses = ref<Demo03Course[]>([]) // 学生课程（一对多）
const grade = ref<Demo03Grade>({ name: '', teacher: '' }) // 学生班级（一对一）
const formSchema = createFormSchema({
  name: [{ required: true, message: '名字不能为空' }],
  sex: [{ required: true, message: '性别不能为空' }],
  birthday: [{ required: true, message: '出生日期不能为空' }],
  description: [{ required: true, message: '简介不能为空' }],
})
const formRef = ref<FormInstance>()

/** 添加课程 */
function handleCourseAdd() {
  courses.value.push({ name: '', score: undefined })
}

/** 移除课程 */
function handleCourseRemove(index: number) {
  courses.value.splice(index, 1)
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/demo/demo03-normal/index')
}

/** 加载学生详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const [student, courseList, gradeData] = await Promise.all([
      getDemo03Student(id),
      getDemo03CourseListByStudentId(id),
      getDemo03GradeByStudentId(id),
    ])
    formData.value = student
    courses.value = courseList
    grade.value = gradeData || { name: '', teacher: '' }
  } catch (error) {
    handleBack()
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 校验课程明细 */
function validateCourses() {
  for (let index = 0; index < courses.value.length; index++) {
    const course = courses.value[index]
    if (!course.name?.trim()) {
      toast.error(`第 ${index + 1} 行课程名称不能为空`)
      return false
    }
    if (course.score == null || String(course.score).trim() === '') {
      toast.error(`第 ${index + 1} 行课程分数不能为空`)
      return false
    }
  }
  return true
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  if (!validateCourses()) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = {
      ...formData.value,
      demo03Courses: courses.value.map(course => ({ ...course, score: course.score != null ? Number(course.score) : undefined })),
      demo03Grade: grade.value,
    } as Demo03StudentNormalSaveReqVO
    if (formData.value.id) {
      await updateDemo03Student(data)
      toast.success('修改成功')
    } else {
      await createDemo03Student(data)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('infra:demo03-normal:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <view class="pb-160rpx">
      <!-- 主表：学生 -->
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border title="学生信息">
          <wd-form-item title="名字" title-width="200rpx" prop="name">
            <wd-input v-model="formData.name" clearable placeholder="请输入名字" />
          </wd-form-item>
          <wd-form-item title="性别" title-width="200rpx" prop="sex" center>
            <wd-radio-group v-model="formData.sex" type="button">
              <wd-radio
                v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_USER_SEX)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </wd-radio>
            </wd-radio-group>
          </wd-form-item>
          <wd-form-item
            title="出生日期"
            title-width="200rpx"
            prop="birthday"
            is-link
            :value="formatDate(formData.birthday)"
            placeholder="请选择出生日期"
            @click="pickerVisible.birthday = true"
          />
          <wd-datetime-picker
            v-model:visible="pickerVisible.birthday"
            :model-value="formData.birthday ?? ''"
            title="请选择出生日期"
            type="date"
            @update:model-value="formData.birthday = $event === '' ? undefined : $event"
          />
          <wd-form-item title="简介" title-width="200rpx" prop="description">
            <wd-textarea v-model="formData.description" clearable placeholder="请输入简介" />
          </wd-form-item>
        </wd-cell-group>
      </wd-form>

      <!-- 子表：学生课程（一对多） -->
      <view class="mt-20rpx flex items-center justify-between px-24rpx py-16rpx">
        <text class="text-28rpx text-[#333] font-semibold">学生课程</text>
        <wd-button size="small" type="primary" variant="plain" @click="handleCourseAdd">
          添加课程
        </wd-button>
      </view>
      <view class="px-24rpx">
        <view v-if="!courses.length" class="rounded-12rpx bg-white py-40rpx text-center text-26rpx text-[#999]">
          暂无课程，点击右上「添加课程」
        </view>
        <view
          v-for="(course, index) in courses"
          :key="index"
          class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="mb-16rpx flex items-center justify-between">
            <text class="text-28rpx text-[#666]">课程 {{ index + 1 }}</text>
            <wd-button size="small" type="danger" variant="plain" @click="handleCourseRemove(index)">
              删除
            </wd-button>
          </view>
          <wd-input v-model="course.name" label="名字" label-width="120rpx" placeholder="请输入课程名字" />
          <wd-input v-model="course.score" label="分数" label-width="120rpx" type="number" placeholder="请输入分数" />
        </view>
      </view>

      <!-- 子表：学生班级（一对一） -->
      <view class="mt-20rpx px-24rpx py-16rpx">
        <text class="text-28rpx text-[#333] font-semibold">学生班级</text>
      </view>
      <view class="px-24rpx">
        <view class="rounded-12rpx bg-white p-24rpx shadow-sm">
          <wd-input v-model="grade.name" label="名字" label-width="120rpx" placeholder="请输入班级名字" />
          <wd-input v-model="grade.teacher" label="班主任" label-width="120rpx" placeholder="请输入班主任" />
        </view>
      </view>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button
        type="primary"
        block
        :loading="formLoading"
        @click="handleSubmit"
      >
        保存
      </wd-button>
    </view>
  </view>
</template>
