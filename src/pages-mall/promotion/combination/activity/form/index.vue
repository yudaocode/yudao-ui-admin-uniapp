<!-- 拼团活动新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { ProductSkuRespVO } from '@/api/mall/product/spu'
import type { CombinationActivityRespVO, CombinationActivitySaveReqVO } from '@/api/mall/promotion/combination'
import type { SpuSkuRow } from '@/pages-mall/promotion/components/spu-sku-editor.vue'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createCombinationActivity, getCombinationActivity, updateCombinationActivity } from '@/api/mall/promotion/combination'
import SpuSkuEditor from '@/pages-mall/promotion/components/spu-sku-editor.vue'
import { fenToYuan, yuanToFen } from '@/utils/number'
import { delay, navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}拼团活动`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const editorRef = ref<InstanceType<typeof SpuSkuEditor>>()
const pickerVisible = ref<Record<string, boolean>>({})
const spuId = ref<number>()
const products = ref<SpuSkuRow[]>([]) // 每个 SKU 的拼团配置（金额为元）
const formData = ref<Partial<CombinationActivitySaveReqVO>>({
  id: undefined,
  name: '',
  startTime: undefined,
  endTime: undefined,
  userSize: 2,
  limitDuration: 24,
  totalLimitCount: 0,
  singleLimitCount: 0,
  virtualGroup: false,
})
const formSchema = createFormSchema({
  name: [{ required: true, message: '活动名称不能为空' }],
  startTime: [{ required: true, message: '开始时间不能为空' }],
  endTime: [{ required: true, message: '结束时间不能为空' }],
  userSize: [{ required: true, message: '成团人数不能为空' }],
  limitDuration: [{ required: true, message: '限制时长不能为空' }],
  totalLimitCount: [{ required: true, message: '总限购数量不能为空' }],
  singleLimitCount: [{ required: true, message: '单次限购数量不能为空' }],
  virtualGroup: [{ required: true, message: '虚拟成团不能为空' }],
})

/** 创建单个 SKU 的拼团配置默认值 */
function createConfig(_sku: ProductSkuRespVO) {
  return {
    combinationPrice: 0,
  }
}

/** 编辑回显：后端 product（分）→ 配置（元） */
function mergeConfig(_config: Record<string, any>, product: Record<string, any>) {
  return {
    combinationPrice: fenToYuan(product.combinationPrice),
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/combination/activity/index')
}

/** 加载拼团活动详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  let data: CombinationActivityRespVO
  try {
    data = await getCombinationActivity(id)
  } catch (error) {
    handleBack()
    throw error
  }
  formData.value = {
    ...data,
    virtualGroup: !!data.virtualGroup,
  }
  if (data.products?.length) {
    spuId.value = data.products[0].spuId
    await editorRef.value?.setFromDetail(data.products[0].spuId!, data.products)
  }
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  // 校验表单
  const result = await formRef.value?.validate()
  if (!result?.valid) {
    return
  }
  if (!spuId.value || !products.value.length) {
    toast.warning('请选择活动商品')
    return
  }
  const submitProducts = products.value.map(row => ({
    spuId: spuId.value,
    skuId: row.skuId,
    combinationPrice: yuanToFen(row.combinationPrice),
  }))
  formLoading.value = true
  try {
    // 提交请求
    const data: Partial<CombinationActivitySaveReqVO> = {
      ...formData.value,
      spuId: spuId.value,
      products: submitProducts,
    }
    if (formData.value.id) {
      await updateCombinationActivity(data as CombinationActivitySaveReqVO)
      toast.success('修改成功')
    } else {
      await createCombinationActivity(data as CombinationActivitySaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-combination-activity:reload')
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
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <view class="p-24rpx">
          <view class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
            <view class="border-b border-[#f0f0f0] px-24rpx py-18rpx text-30rpx text-[#333] font-semibold">
              活动信息
            </view>
            <wd-cell-group border>
              <wd-form-item title="活动名称" title-width="200rpx" prop="name">
                <wd-input v-model="formData.name" clearable placeholder="请输入活动名称" />
              </wd-form-item>
              <wd-form-item title="开始时间" title-width="200rpx" prop="startTime" is-link placeholder="请选择开始时间" :value="formatDateTime(formData.startTime)" @click="pickerVisible.startTime = true" />
              <wd-datetime-picker v-model:visible="pickerVisible.startTime" :model-value="formData.startTime ?? ''" title="请选择开始时间" type="datetime" @update:model-value="formData.startTime = $event === '' ? undefined : $event" />
              <wd-form-item title="结束时间" title-width="200rpx" prop="endTime" is-link placeholder="请选择结束时间" :value="formatDateTime(formData.endTime)" @click="pickerVisible.endTime = true" />
              <wd-datetime-picker v-model:visible="pickerVisible.endTime" :model-value="formData.endTime ?? ''" title="请选择结束时间" type="datetime" @update:model-value="formData.endTime = $event === '' ? undefined : $event" />
              <wd-form-item title="成团人数" title-width="200rpx" prop="userSize" center>
                <wd-input-number v-model="formData.userSize" :min="2" />
              </wd-form-item>
              <wd-form-item title="限制时长(时)" title-width="200rpx" prop="limitDuration" center>
                <wd-input-number v-model="formData.limitDuration" :min="0" />
              </wd-form-item>
              <wd-form-item title="总限购" title-width="200rpx" prop="totalLimitCount" center>
                <wd-input-number v-model="formData.totalLimitCount" :min="0" />
              </wd-form-item>
              <wd-form-item title="单次限购" title-width="200rpx" prop="singleLimitCount" center>
                <wd-input-number v-model="formData.singleLimitCount" :min="0" />
              </wd-form-item>
              <wd-form-item title="虚拟成团" title-width="200rpx" prop="virtualGroup" center>
                <wd-radio-group v-model="formData.virtualGroup" type="button">
                  <wd-radio :value="true">
                    是
                  </wd-radio>
                  <wd-radio :value="false">
                    否
                  </wd-radio>
                </wd-radio-group>
              </wd-form-item>
            </wd-cell-group>
          </view>

          <!-- 拼团商品 -->
          <view class="mb-160rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
            <view class="border-b border-[#f0f0f0] px-24rpx py-18rpx text-30rpx text-[#333] font-semibold">
              拼团商品
            </view>
            <view class="p-24rpx">
              <SpuSkuEditor
                ref="editorRef"
                v-model="products"
                v-model:spu-id="spuId"
                :create-config="createConfig"
                :merge-config="mergeConfig"
              >
                <template #sku="{ row }">
                  <view class="flex items-center gap-12rpx py-8rpx">
                    <text class="w-160rpx shrink-0 text-26rpx text-[#666]">拼团价(元)</text>
                    <wd-input-number v-model="row.combinationPrice" :min="0" :step="0.01" :precision="2" />
                  </view>
                </template>
              </SpuSkuEditor>
            </view>
          </view>
        </view>
      </wd-form>
    </scroll-view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
