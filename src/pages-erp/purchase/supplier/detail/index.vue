<!-- 供应商详情页 -->
<script lang="ts" setup>
import type { ErpSupplierRespVO } from '@/api/erp/purchase/supplier'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteSupplier, getSupplier } from '@/api/erp/purchase/supplier'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { formatPercent } from '@/utils/number'

const props = defineProps<{ id?: number }>()
definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<ErpSupplierRespVO>()
const deleting = ref(false)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-erp/purchase/supplier/index')
}

/** 加载供应商详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getSupplier(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑供应商 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-erp/purchase/supplier/form/index?id=${id}` })
}

/** 删除供应商 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该供应商吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteSupplier(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('erp:supplier:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  uni.$on('erp:supplier:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('erp:supplier:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="供应商详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="名称" :value="detailData?.name" />
        <wd-cell title="联系人" :value="detailData?.contact" />
        <wd-cell title="手机号码" :value="detailData?.mobile" />
        <wd-cell title="联系电话" :value="detailData?.telephone" />
        <wd-cell title="电子邮箱" :value="detailData?.email" />
        <wd-cell title="传真" :value="detailData?.fax" />
        <wd-cell title="开启状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="排序" :value="detailData?.sort" />
        <wd-cell title="纳税人识别号" :value="detailData?.taxNo" />
        <wd-cell title="税率(%)" :value="formatPercent(detailData?.taxPercent)" />
        <wd-cell title="开户行" :value="detailData?.bankName" />
        <wd-cell title="开户账号" :value="detailData?.bankAccount" />
        <wd-cell title="开户地址" :value="detailData?.bankAddress" />
        <wd-cell title="备注" :value="detailData?.remark" />
      </wd-cell-group>

      <!-- 底部留白：避免内容被固定操作栏遮挡 -->
      <view class="h-160rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="hasAccessByCodes(['erp:supplier:update']) || hasAccessByCodes(['erp:supplier:delete'])" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="hasAccessByCodes(['erp:supplier:update'])" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="hasAccessByCodes(['erp:supplier:delete'])" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
