<script lang="ts" setup>
import type { HrmEmployeeTrainingExperienceRespVO } from '@/api/hrm/employee/training-experience'

import { onMounted, ref, watch } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  deleteEmployeeTrainingExperience,
  getEmployeeTrainingExperienceList,
} from '@/api/hrm/employee/training-experience'
import { useAccess } from '@/hooks/useAccess'
import { formatHrmDateRange } from '@/pages-hrm/utils'

import TrainingExperienceForm from './training-experience-form.vue'

const props = defineProps<{ employeeId: number }>()
const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const list = ref<HrmEmployeeTrainingExperienceRespVO[]>([])
const formRef = ref<InstanceType<typeof TrainingExperienceForm>>()

/** 加载培训经历列表 */
async function getList() {
  if (!props.employeeId) {
    list.value = []
    return
  }
  list.value = await getEmployeeTrainingExperienceList(props.employeeId)
}

/** 新增或编辑培训经历 */
function handleForm(row?: HrmEmployeeTrainingExperienceRespVO) {
  formRef.value?.open(props.employeeId, row)
}

/** 删除培训经历 */
async function handleDelete(item: HrmEmployeeTrainingExperienceRespVO) {
  if (!item.id) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: `确认删除培训经历“${item.course || ''}”吗？` })
  } catch {
    return
  }
  await deleteEmployeeTrainingExperience(item.id)
  toast.success('删除成功')
  await getList()
}

watch(() => props.employeeId, () => getList())

/** 初始化 */
onMounted(getList)

defineExpose({ getList })
</script>

<template>
  <view class="p-24rpx pb-8rpx">
    <view class="mb-16rpx flex items-center justify-between">
      <text class="text-28rpx text-[#333] font-semibold">
        培训经历
      </text>
      <text
        v-if="hasAccessByCodes(['hrm:employee:update'])"
        class="text-28rpx text-[#1677ff]"
        @click="handleForm()"
      >
        新增
      </text>
    </view>
    <view v-if="!list.length" class="py-40rpx text-center text-28rpx text-[#999]">
      暂无培训经历
    </view>
    <view
      v-for="item in list"
      :key="item.id"
      class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
    >
      <view class="mb-12rpx text-30rpx text-[#333] font-semibold">
        {{ item.course }}
      </view>
      <view class="mb-8rpx text-26rpx text-[#666]">
        机构：{{ item.organizationName }}
      </view>
      <view class="mb-8rpx text-26rpx text-[#666]">
        起止：{{ formatHrmDateRange(item.startTime, item.endTime) }}
      </view>
      <view class="mb-8rpx text-26rpx text-[#666]">
        时长/成绩：{{ item.duration }} / {{ item.result }}
      </view>
      <view class="mb-16rpx text-26rpx text-[#666]">
        证书：{{ item.certificateName }}
      </view>
      <view
        v-if="hasAccessByCodes(['hrm:employee:update']) || hasAccessByCodes(['hrm:employee:delete'])"
        class="flex gap-32rpx border-t border-[#f0f0f0] pt-16rpx"
      >
        <text
          v-if="hasAccessByCodes(['hrm:employee:update'])"
          class="text-28rpx text-[#1677ff]"
          @click="handleForm(item)"
        >
          编辑
        </text>
        <text
          v-if="hasAccessByCodes(['hrm:employee:delete'])"
          class="text-28rpx text-[#f5222d]"
          @click="handleDelete(item)"
        >
          删除
        </text>
      </view>
    </view>
    <TrainingExperienceForm ref="formRef" @success="getList" />
  </view>
</template>
