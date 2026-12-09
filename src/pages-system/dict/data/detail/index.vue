<!-- 字典数据详情页 -->
<script lang="ts" setup>
import type { TagType } from '@wot-ui/ui/components/wd-tag/types'
import type { DictDataRespVO } from '@/api/system/dict/data'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deleteDictData, getDictData } from '@/api/system/dict/data'
import { useAccess } from '@/hooks/useAccess'
import { useDictStore } from '@/store/dict'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

/** 颜色类型 => wd-tag 的 type 映射 */
const COLOR_TYPE_MAP: Record<string, TagType> = {
  default: 'default',
  primary: 'primary',
  success: 'success',
  info: 'default',
  warning: 'warning',
  danger: 'danger',
}

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const dictStore = useDictStore()
const detailData = ref<DictDataRespVO>() // 详情数据
const deleting = ref(false) // 删除中

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/dict/index')
}

/** 获取标签类型 */
function getTagType(colorType: string): TagType {
  return COLOR_TYPE_MAP[colorType] || 'default'
}

/** 加载字典数据详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) return
  try {
    toast.loading('加载中...')
    detailData.value = await getDictData(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑字典数据 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) return
  uni.navigateTo({
    url: `/pages-system/dict/data/form/index?id=${id}`,
  })
}

/** 删除字典数据 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) return
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该字典数据吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteDictData(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('system:dict-data:reload')
    void dictStore.refreshDictCache() // 同步字典缓存，供 BPM 表单等页面使用最新字典
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  uni.$on('system:dict-data:reload', getDetail)
  await getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('system:dict-data:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="字典数据详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="字典编码" :value="detailData?.id" />
        <wd-cell title="字典类型" :value="detailData?.dictType" />
        <wd-cell title="字典标签" :value="detailData?.label" />
        <wd-cell title="字典键值" :value="detailData?.value" />
        <wd-cell title="字典排序" :value="detailData?.sort" />
        <wd-cell title="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="颜色类型">
          <wd-tag v-if="detailData?.colorType" :type="getTagType(detailData.colorType)">
            {{ detailData.colorType }}
          </wd-tag>
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="CSS Class">
          <view v-if="detailData?.cssClass" class="rounded-4rpx px-8rpx py-2rpx text-24rpx text-white" :style="{ backgroundColor: detailData.cssClass }">
            {{ detailData.cssClass }}
          </view>
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['system:dict:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['system:dict:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
