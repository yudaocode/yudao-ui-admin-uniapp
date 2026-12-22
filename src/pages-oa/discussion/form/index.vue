<!-- 讨论发布和修改表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { OaDiscussionSaveReqVO } from '@/api/oa/discussion'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createDiscussion, getDiscussion, updateDiscussion } from '@/api/oa/discussion'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, OA_DISCUSSION_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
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
const isUpdate = computed(() => !!props.id) // 是否修改
const title = computed(() => `${props.id ? '修改' : '发布'}讨论`)
const formLoading = ref(false) // 表单提交状态
const formData = ref<Partial<OaDiscussionSaveReqVO>>(createDefaultFormData()) // 表单数据；正文为纯文本编辑
const startTimeVisible = ref(false) // 开始时间选择器显示状态
const endTimeVisible = ref(false) // 结束时间选择器显示状态
const colorPalette = ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399', '#9B59B6'] // 投票选项预设颜色
const formSchema = createFormSchema({
  type: [{ required: true, message: '讨论类型不能为空' }],
  title: [{ required: true, message: '标题不能为空' }, { max: 255 }],
}) // 表单校验规则
const formRef = ref<FormInstance>() // 表单组件引用

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-oa/discussion/manage/index')
}

/** 创建讨论默认表单数据 */
function createDefaultFormData(): Partial<OaDiscussionSaveReqVO> {
  return {
    type: OA_DISCUSSION_TYPE.DISCUSSION,
    title: '',
    content: '',
    fileUrls: [],
    voteMultiple: false,
    voteOptions: [
      { title: '', color: '#409EFF', sort: 0 },
      { title: '', color: '#67C23A', sort: 1 },
    ],
  }
}

/** 加载讨论详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    formData.value = await getDiscussion(id)
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 新增投票选项 */
function handleAddVoteOption() {
  formData.value.voteOptions!.push({
    title: '',
    color: colorPalette[formData.value.voteOptions!.length % colorPalette.length],
    sort: formData.value.voteOptions!.length,
  })
}

/** 删除投票选项 */
function handleDeleteVoteOption(index: number) {
  if (formData.value.voteOptions!.length <= 2) {
    return
  }
  formData.value.voteOptions!.splice(index, 1)
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  // 投票类型校验选项和时间
  const isVote = formData.value.type === OA_DISCUSSION_TYPE.VOTE
  if (isVote) {
    const options = formData.value.voteOptions || []
    if (options.length < 2 || options.some(item => !item.title.trim())) {
      toast.warning('请至少填写两个投票选项')
      return
    }
    if (formData.value.voteStartTime == null || formData.value.voteEndTime == null) {
      toast.warning('请选择投票开始时间和结束时间')
      return
    }
    if (formData.value.voteEndTime <= formData.value.voteStartTime) {
      toast.warning('投票结束时间必须晚于开始时间')
      return
    }
  }

  formLoading.value = true
  try {
    // 非投票类型清空投票配置
    const data = {
      ...formData.value,
      voteMultiple: isVote ? formData.value.voteMultiple : undefined,
      voteStartTime: isVote ? formData.value.voteStartTime : undefined,
      voteEndTime: isVote ? formData.value.voteEndTime : undefined,
      voteOptions: isVote
        ? formData.value.voteOptions?.map((item, index) => ({
            title: item.title,
            color: item.color,
            sort: index,
          }))
        : [],
    } as OaDiscussionSaveReqVO
    if (formData.value.id) {
      await updateDiscussion(data)
      toast.success('修改成功')
    } else {
      await createDiscussion(data)
      toast.success('发布成功')
    }
    uni.$emit('oa:discussion:reload')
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

    <!-- 表单区域 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <yd-form-picker
            v-model="formData.type"
            label="讨论类型"
            label-width="180rpx"
            prop="type"
            :dict-type="DICT_TYPE.OA_DISCUSSION_TYPE"
            placeholder="请选择讨论类型"
            :disabled="isUpdate"
          />
          <wd-form-item title="标题" title-width="180rpx" prop="title">
            <wd-input
              v-model="formData.title"
              clearable
              :maxlength="255"
              placeholder="请输入讨论标题"
            />
          </wd-form-item>
          <wd-form-item title="正文" title-width="180rpx" prop="content">
            <wd-textarea
              v-model="formData.content"
              clearable
              placeholder="请输入讨论内容"
              :maxlength="2000"
              show-word-limit
            />
          </wd-form-item>
          <wd-form-item title="附件" title-width="180rpx" prop="fileUrls">
            <yd-upload-file v-model="formData.fileUrls" :max-number="10" directory="oa/discussion" />
          </wd-form-item>
        </wd-cell-group>

        <!-- 投票配置 -->
        <template v-if="formData.type === OA_DISCUSSION_TYPE.VOTE">
          <wd-cell-group border>
            <wd-form-item title="允许多选" title-width="180rpx" prop="voteMultiple" center>
              <wd-switch v-model="formData.voteMultiple" :disabled="isUpdate" />
            </wd-form-item>
            <wd-form-item title="开始时间" title-width="180rpx" prop="voteStartTime">
              <view class="flex items-center justify-end" @click="!isUpdate && (startTimeVisible = true)">
                <text class="text-28rpx" :class="formData.voteStartTime == null ? 'text-[#999]' : 'text-[#333]'">
                  {{ formData.voteStartTime == null ? '请选择开始时间' : formatDateTime(formData.voteStartTime) }}
                </text>
              </view>
            </wd-form-item>
            <wd-form-item title="结束时间" title-width="180rpx" prop="voteEndTime">
              <view class="flex items-center justify-end" @click="endTimeVisible = true">
                <text class="text-28rpx" :class="formData.voteEndTime == null ? 'text-[#999]' : 'text-[#333]'">
                  {{ formData.voteEndTime == null ? '请选择结束时间' : formatDateTime(formData.voteEndTime) }}
                </text>
              </view>
            </wd-form-item>
          </wd-cell-group>

          <!-- 投票选项 -->
          <view class="mt-20rpx bg-white p-24rpx">
            <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
              投票选项
            </view>
            <view
              v-for="(option, index) in formData.voteOptions"
              :key="index"
              class="mb-16rpx"
            >
              <view class="flex items-center gap-12rpx">
                <wd-input
                  v-model="option.title"
                  class="flex-1"
                  :placeholder="`选项 ${index + 1}`"
                  :maxlength="200"
                  :disabled="isUpdate"
                />
                <text
                  v-if="!isUpdate"
                  class="shrink-0 text-26rpx text-[#f5222d]"
                  :class="{ 'opacity-40': formData.voteOptions!.length <= 2 }"
                  @click="handleDeleteVoteOption(index)"
                >
                  删除
                </text>
              </view>
              <!-- 选项颜色：预设色板 -->
              <view class="mt-8rpx flex items-center gap-12rpx">
                <view
                  v-for="color in colorPalette"
                  :key="color"
                  class="h-36rpx w-36rpx rounded-full"
                  :class="option.color === color ? 'ring-2rpx ring-offset-2rpx ring-[#333]' : ''"
                  :style="{ backgroundColor: color }"
                  @click="!isUpdate && (option.color = color)"
                />
              </view>
            </view>
            <wd-button
              v-if="!isUpdate"
              variant="plain"
              size="small"
              @click="handleAddVoteOption"
            >
              新增选项
            </wd-button>
          </view>
        </template>
      </wd-form>
      <wd-datetime-picker
        v-model:visible="startTimeVisible"
        :model-value="formData.voteStartTime ?? ''"
        type="datetime"
        title="开始时间"
        @update:model-value="formData.voteStartTime = $event === '' ? undefined : $event"
      />
      <wd-datetime-picker
        v-model:visible="endTimeVisible"
        :model-value="formData.voteEndTime ?? ''"
        type="datetime"
        title="结束时间"
        @update:model-value="formData.voteEndTime = $event === '' ? undefined : $event"
      />
    </view>

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <wd-button
        type="primary"
        block
        :loading="formLoading"
        @click="handleSubmit"
      >
        {{ isUpdate ? '保存' : '发布' }}
      </wd-button>
    </view>
  </view>
</template>
