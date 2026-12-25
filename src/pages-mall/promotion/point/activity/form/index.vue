<!-- 积分商城活动新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { ProductSkuRespVO } from '@/api/mall/product/spu'
import type { PointActivityRespVO, PointActivitySaveReqVO, PointProductSaveReqVO } from '@/api/mall/promotion/point'
import type { SpuSkuRow } from '@/pages-mall/promotion/components/spu-sku-editor.vue'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createPointActivity, getPointActivity, updatePointActivity } from '@/api/mall/promotion/point'
import SpuSkuEditor from '@/pages-mall/promotion/components/spu-sku-editor.vue'
import { fenToYuan, yuanToFen } from '@/utils/number'
import { delay, navigateBackPlus } from '@/utils'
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
const title = computed(() => `${props.id ? '编辑' : '新增'}积分商城`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const editorRef = ref<InstanceType<typeof SpuSkuEditor>>()
const spuId = ref<number>()
const products = ref<SpuSkuRow[]>([]) // 每个 SKU 的兑换配置（金额为元）
const formData = ref<Partial<PointActivitySaveReqVO>>({
  id: undefined,
  sort: 0,
  remark: '',
})
const formSchema = createFormSchema({})

/** 创建单个 SKU 的兑换配置默认值 */
function createConfig(_sku: ProductSkuRespVO) {
  return {
    point: 0,
    price: 0,
    stock: 0,
    count: 0,
  }
}

/** 编辑回显：后端 product（分）→ 配置（元） */
function mergeConfig(_config: Record<string, any>, product: Record<string, any>) {
  return {
    point: product.point ?? 0,
    price: fenToYuan(product.price),
    stock: product.stock ?? 0,
    count: product.count ?? 0,
  }
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mall/promotion/point/activity/index')
}

/** 加载积分商城活动详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  let data: PointActivityRespVO | null
  try {
    data = await getPointActivity(id)
  } catch (error) {
    handleBack()
    throw error
  }
  if (!data) {
    toast.warning('记录不存在或已删除')
    return delay(handleBack)
  }
  formData.value = { ...data }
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
  // activityId、activityStatus 由后端按活动回填，前端提交时不带
  const submitProducts: Omit<PointProductSaveReqVO, 'activityId' | 'activityStatus'>[] = products.value.map(row => ({
    spuId: spuId.value,
    skuId: row.skuId,
    point: Number(row.point) || 0,
    price: yuanToFen(row.price),
    stock: Number(row.stock) || 0,
    count: Number(row.count) || 0,
  }))
  formLoading.value = true
  try {
    // 提交请求
    const data: Omit<Partial<PointActivitySaveReqVO>, 'products'> & { products: typeof submitProducts } = {
      ...formData.value,
      spuId: spuId.value,
      products: submitProducts,
    }
    if (formData.value.id) {
      await updatePointActivity(data as PointActivitySaveReqVO)
      toast.success('修改成功')
    } else {
      await createPointActivity(data as PointActivitySaveReqVO)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('mall:promotion-point-activity:reload')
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
              <wd-form-item title="排序" title-width="200rpx" prop="sort" center>
                <wd-input-number v-model="formData.sort" :min="0" />
              </wd-form-item>
              <wd-form-item title="备注" title-width="200rpx">
                <wd-textarea v-model="formData.remark" clearable :maxlength="500" placeholder="请输入备注" />
              </wd-form-item>
            </wd-cell-group>
          </view>

          <!-- 积分商品 -->
          <view class="mb-160rpx overflow-hidden rounded-12rpx bg-white shadow-sm">
            <view class="border-b border-[#f0f0f0] px-24rpx py-18rpx text-30rpx text-[#333] font-semibold">
              积分商品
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
                    <text class="w-160rpx shrink-0 text-26rpx text-[#666]">兑换积分</text>
                    <wd-input-number v-model="row.point" :min="0" />
                  </view>
                  <view class="flex items-center gap-12rpx py-8rpx">
                    <text class="w-160rpx shrink-0 text-26rpx text-[#666]">兑换金额(元)</text>
                    <wd-input-number v-model="row.price" :min="0" :step="0.01" :precision="2" />
                  </view>
                  <view class="flex items-center gap-12rpx py-8rpx">
                    <text class="w-160rpx shrink-0 text-26rpx text-[#666]">兑换库存</text>
                    <wd-input-number v-model="row.stock" :min="0" />
                  </view>
                  <view class="flex items-center gap-12rpx py-8rpx">
                    <text class="w-160rpx shrink-0 text-26rpx text-[#666]">每人限兑</text>
                    <wd-input-number v-model="row.count" :min="0" />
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
