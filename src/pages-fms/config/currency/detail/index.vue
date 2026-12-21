<!-- 币别详情页 -->
<script lang="ts" setup>
import type { FmsCurrencyRespVO } from '@/api/fms/config/currency'

import { onUnload } from '@dcloudio/uni-app'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteCurrency, getCurrencyList } from '@/api/fms/config/currency'
import { useAccess } from '@/hooks/useAccess'
import { formatFmsExchangeRate } from '@/pages-fms/utils'
import { useFmsStore } from '@/store/fms'
import { delay, navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const fmsStore = useFmsStore()
const detailData = ref<Partial<FmsCurrencyRespVO>>({})
const deleting = ref(false)

const canEdit = computed(() => fmsStore.isAccountSetWritable && hasAccessByCodes(['fms:config:currency:update'])) // 仅账套可写且有权限时可编辑
const canDelete = computed(() =>
  fmsStore.isAccountSetWritable
  && !detailData.value.standard
  && hasAccessByCodes(['fms:config:currency:delete']),
) // 本位币不允许删除

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-fms/config/currency/index')
}

/** 加载币别详情（币别无 /get 接口，从账套级列表中查找） */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  const accountSetId = fmsStore.accountSet?.id
  if (!accountSetId) {
    return
  }
  const list = await getCurrencyList(accountSetId)
  const currency = list.find(item => item.id === parseId(props.id))
  if (currency) {
    detailData.value = currency
  }
}

/** 编辑币别 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-fms/config/currency/form/index?id=${id}` })
}

/** 删除币别 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  const accountSetId = fmsStore.accountSet?.id
  if (!accountSetId) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: `是否确认删除币别“${detailData.value.name}”？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteCurrency(accountSetId, id)
    toast.success('删除成功')
    uni.$emit('fms:config:currency:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await fmsStore.loadAccountSetList()
  await getDetail()
  uni.$on('fms:config:currency:reload', getDetail)
})

/** 卸载 */
onUnload(() => {
  uni.$off('fms:config:currency:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="币别详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情信息 -->
    <view v-if="detailData.id" class="p-24rpx">
      <wd-cell-group border>
        <wd-cell title="币别编码" :value="detailData.code" />
        <wd-cell title="币别名称" :value="detailData.name" />
        <wd-cell title="汇率" :value="formatFmsExchangeRate(detailData.exchangeRate)" />
        <wd-cell title="本位币" :value="detailData.standard ? '是' : '否'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view v-if="canEdit || canDelete" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="canEdit" class="flex-1" type="primary" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="canDelete" class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
