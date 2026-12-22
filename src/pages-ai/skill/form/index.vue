<!-- 技能新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiSkillSaveReqVO } from '@/api/ai/skill'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createSkillMy, getSkill, updateSkillMy } from '@/api/ai/skill'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}技能`)
const formLoading = ref(false)
const formData = ref<AiSkillSaveReqVO>({
  name: '',
  description: '',
  version: '1.0.0',
  status: CommonStatusEnum.ENABLE,
})
const formSchema = createFormSchema({
  name: [
    { required: true, message: '技能名称不能为空' },
    { max: 100, message: '技能名称不能超过 100 个字符' },
    { pattern: /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/i, message: '仅支持英文字母、数字、中划线，且不能以中划线开头或结尾' },
  ],
  description: [{ required: true, message: '技能简介不能为空' }],
  version: [{ required: true, message: '版本不能为空' }],
  status: [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/skill/index')
}

/** 加载详情：只回填表单字段 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getSkill(id)
    formData.value = {
      id: data.id,
      name: data.name,
      description: data.description,
      version: data.version,
      status: data.status,
    }
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }

  formLoading.value = true
  try {
    if (formData.value.id) {
      await updateSkillMy(formData.value)
      toast.success('修改成功')
    } else {
      await createSkillMy(formData.value)
      toast.success('新增成功')
    }
    uni.$emit('ai:skill:reload')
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

    <!-- 新增提示 -->
    <view v-if="!props.id" class="mx-24rpx mt-24rpx rounded-12rpx bg-[#e6f4ff] px-24rpx py-16rpx text-24rpx text-[#1677ff] leading-36rpx">
      创建后自动生成 SKILL.md 与 scripts/、reference/，可在「文件管理」中编辑
    </view>

    <!-- 表单区域 -->
    <view :class="props.id ? '' : 'mt-24rpx'">
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="技能名称" title-width="200rpx" prop="name">
            <wd-input
              v-model="formData.name"
              :disabled="!!props.id"
              :maxlength="100"
              clearable
              placeholder="英文字母/数字/中划线，如 order-analysis"
            />
          </wd-form-item>
          <wd-form-item title="技能简介" title-width="200rpx" prop="description">
            <wd-textarea
              v-model="formData.description"
              :maxlength="1024"
              show-word-limit
              clearable
              placeholder="请输入技能简介"
            />
            <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
              给人阅读的简介，用于列表与市场展示；模型看到的说明取自 SKILL.md 头信息的 description
            </view>
          </wd-form-item>
          <wd-form-item title="版本" title-width="200rpx" prop="version">
            <wd-input v-model="formData.version" :maxlength="32" clearable placeholder="请输入版本" />
          </wd-form-item>
          <wd-form-item title="状态" title-width="200rpx" prop="status" center>
            <wd-radio-group v-model="formData.status" type="button">
              <wd-radio
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </wd-radio>
            </wd-radio-group>
          </wd-form-item>
        </wd-cell-group>
      </wd-form>
    </view>

    <!-- 底部保存按钮 -->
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
