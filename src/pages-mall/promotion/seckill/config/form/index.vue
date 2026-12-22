<!-- 秒杀时段新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { SeckillConfigSaveReqVO } from '@/api/mall/promotion/seckill'

import { computed, onMounted, reactive, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createSeckillConfig, getSeckillConfig, updateSeckillConfig } from '@/api/mall/promotion/seckill'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'
import { padTimeSeconds, trimTimeSeconds } from '@/utils/date'

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}秒杀时段`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const timePickerVisible = reactive({ start: false, end: false })
const formData = ref<Partial<SeckillConfigSaveReqVO>>({
  id: undefined,
  name: '',
  startTime: '00:00',
  endTime: '01:00',
  sliderPicUrls: [],
  status: CommonStatusEnum.ENABLE,
})
const formSchema = createFormSchema({
  name: [{ required: true, message: '时段名称不能为空' }],
  startTime: [{ required: true, message: '开始时间不能为空' }],
  endTime: [{ required: true, message: '结束时间不能为空' }],
  sliderPicUrls: [{ required: true, message: '轮播图不能为空' }],
  status: [{ required: true, message: '开启状态不能为空' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/seckill/config/index')
}

/** 加载秒杀时段详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getSeckillConfig(id)
    if (!data) {
      toast.warning('记录不存在或已删除')
      return delay(handleBack)
    }
    formData.value = {
      ...data,
      startTime: trimTimeSeconds(data.startTime),
      endTime: trimTimeSeconds(data.endTime),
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
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    // 时段选择器产出 HH:mm
    const data: Partial<SeckillConfigSaveReqVO> = {
      ...formData.value,
      startTime: padTimeSeconds(formData.value.startTime),
      endTime: padTimeSeconds(formData.value.endTime),
    }
    if (formData.value.id) {
      await updateSeckillConfig(data as SeckillConfigSaveReqVO)
      toast.success('修改成功')
    } else {
      await createSeckillConfig(data as SeckillConfigSaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-seckill-config:reload')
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

    <!-- 表单 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <wd-form-item title="时段名称" title-width="200rpx" prop="name">
            <wd-input v-model="formData.name" clearable placeholder="请输入时段名称" />
          </wd-form-item>
          <wd-form-item title="开始时间" title-width="200rpx" prop="startTime" is-link :value="formData.startTime" placeholder="请选择开始时间" @click="timePickerVisible.start = true" />
          <wd-datetime-picker v-model="formData.startTime" v-model:visible="timePickerVisible.start" title="请选择开始时间" type="time" />
          <wd-form-item title="结束时间" title-width="200rpx" prop="endTime" is-link :value="formData.endTime" placeholder="请选择结束时间" @click="timePickerVisible.end = true" />
          <wd-datetime-picker v-model="formData.endTime" v-model:visible="timePickerVisible.end" title="请选择结束时间" type="time" />
          <wd-form-item title="轮播图" title-width="200rpx" prop="sliderPicUrls">
            <yd-upload-imgs v-model="formData.sliderPicUrls" :max-number="9" />
          </wd-form-item>
          <wd-form-item title="开启状态" title-width="200rpx" prop="status" center>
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

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
