<!-- 秒杀活动新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { ProductSkuRespVO } from '@/api/mall/product/spu'
import type { SeckillActivityDetailRespVO, SeckillActivitySaveReqVO, SeckillConfigRespVO } from '@/api/mall/promotion/seckill'
import type { SpuSkuRow } from '@/pages-mall/promotion/components/spu-sku-editor.vue'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { isIdType, parseId } from '@/utils/id'
import { createSeckillActivity, getSeckillActivity, getSeckillConfigList, updateSeckillActivity } from '@/api/mall/promotion/seckill'
import SpuSkuEditor from '@/pages-mall/promotion/components/spu-sku-editor.vue'
import { fenToYuan, yuanToFen } from '@/utils/number'
import { delay, navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{ id?: number | any }>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${props.id ? '编辑' : '新增'}秒杀活动`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const editorRef = ref<InstanceType<typeof SpuSkuEditor>>()
const pickerVisible = ref<Record<string, boolean>>({})
const spuId = ref<number>()
const products = ref<SpuSkuRow[]>([]) // 每个 SKU 的秒杀配置（金额为元）
const configList = ref<SeckillConfigRespVO[]>([]) // 秒杀时段列表
const configIds = ref<number[]>([]) // 选中的秒杀时段编号
const formData = ref<Partial<SeckillActivitySaveReqVO>>({
  id: undefined,
  name: '',
  startTime: undefined,
  endTime: undefined,
  totalLimitCount: 0,
  singleLimitCount: 0,
  sort: 0,
  remark: '',
})
const formSchema = createFormSchema({
  name: [{ required: true, message: '活动名称不能为空' }],
  startTime: [{ required: true, message: '开始时间不能为空' }],
  endTime: [{ required: true, message: '结束时间不能为空' }],
})

/** 单个 SKU 的秒杀配置：秒杀库存用 seckillStock，与编辑器行上的商品库存 stock 分开 */
interface SeckillSkuConfig {
  seckillPrice: number // 秒杀价（元）
  seckillStock: number // 秒杀库存
}

/** 创建单个 SKU 的秒杀配置默认值：秒杀库存以商品库存为初值 */
function createConfig(sku: ProductSkuRespVO): SeckillSkuConfig {
  return {
    seckillPrice: 0,
    seckillStock: sku.stock,
  }
}

/** 编辑回显：后端 product（分）→ 配置（元） */
function mergeConfig(_config: Record<string, any>, product: Record<string, any>): SeckillSkuConfig {
  return {
    seckillPrice: fenToYuan(product.seckillPrice),
    seckillStock: product.stock ?? 0,
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/seckill/activity/index')
}

/** 加载秒杀活动详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  let data: SeckillActivityDetailRespVO
  try {
    data = await getSeckillActivity(id)
  } catch (error) {
    handleBack()
    throw error
  }
  formData.value = {
    ...data,
  }
  configIds.value = String(data.configIds || '').split(',').map(parseId).filter(isIdType).filter(Boolean)
  if (data.products?.length) {
    spuId.value = data.spuId
    await editorRef.value?.setFromDetail(data.spuId, data.products)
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
  if (!configIds.value.length) {
    toast.warning('请选择秒杀时段')
    return
  }
  const submitProducts = products.value.map(row => ({
    spuId: spuId.value,
    skuId: row.skuId,
    seckillPrice: yuanToFen(row.seckillPrice),
    stock: Number(row.seckillStock) || 0,
  }))
  formLoading.value = true
  try {
    // 提交请求
    const data = {
      ...formData.value,
      spuId: spuId.value,
      configIds: configIds.value,
      products: submitProducts,
    } as any
    if (formData.value.id) {
      await updateSeckillActivity(data as SeckillActivitySaveReqVO)
      toast.success('修改成功')
    } else {
      await createSeckillActivity(data as SeckillActivitySaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-seckill-activity:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  configList.value = await getSeckillConfigList()
  await getDetail()
})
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
              <wd-form-item title="总限购" title-width="200rpx" prop="totalLimitCount" center>
                <wd-input-number v-model="formData.totalLimitCount" :min="0" />
              </wd-form-item>
              <wd-form-item title="单次限购" title-width="200rpx" prop="singleLimitCount" center>
                <wd-input-number v-model="formData.singleLimitCount" :min="0" />
              </wd-form-item>
              <wd-form-item title="排序" title-width="200rpx" prop="sort" center>
                <wd-input-number v-model="formData.sort" :min="0" />
              </wd-form-item>
              <wd-form-item title="备注" title-width="200rpx">
                <wd-textarea v-model="formData.remark" clearable :maxlength="500" placeholder="请输入备注" />
              </wd-form-item>
            </wd-cell-group>
          </view>

          <!-- 秒杀时段 -->
          <view class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
            <view class="border-b border-[#f0f0f0] px-24rpx py-18rpx text-30rpx text-[#333] font-semibold">
              秒杀时段
            </view>
            <view class="p-24rpx">
              <wd-checkbox-group v-model="configIds" type="button">
                <wd-checkbox v-for="config in configList" :key="config.id" :name="config.id">
                  {{ config.name }}
                </wd-checkbox>
              </wd-checkbox-group>
            </view>
          </view>

          <!-- 秒杀商品 -->
          <view class="mb-160rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
            <view class="border-b border-[#f0f0f0] px-24rpx py-18rpx text-30rpx text-[#333] font-semibold">
              秒杀商品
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
                    <text class="w-160rpx shrink-0 text-26rpx text-[#666]">秒杀价(元)</text>
                    <wd-input-number v-model="row.seckillPrice" :min="0" :step="0.01" :precision="2" />
                  </view>
                  <view class="flex items-center gap-12rpx py-8rpx">
                    <text class="w-160rpx shrink-0 text-26rpx text-[#666]">秒杀库存</text>
                    <wd-input-number v-model="row.seckillStock" :min="0" />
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
