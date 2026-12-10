<script lang="ts" setup>
import type { MesMdWorkstationPageReqVO, MesMdWorkstationRespVO } from '@/api/mes/md/workstation'

import { computed, reactive, ref, watch } from 'vue'

import { getWorkstation, getWorkstationPage } from '@/api/mes/md/workstation'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'

const props = withDefaults(defineProps<{
  modelValue?: number
  disabled?: boolean
  clearable?: boolean
}>(), {
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: MesMdWorkstationRespVO | undefined]
  'confirm': [item: MesMdWorkstationRespVO]
  'clear': []
}>()

const visible = ref(false)
const list = ref<MesMdWorkstationRespVO[]>([])
const selectedItem = ref<MesMdWorkstationRespVO>() // 当前选中工作站
const selected = ref<MesMdWorkstationRespVO>()
const pagingRef = ref<ZPagingRef<MesMdWorkstationRespVO>>()
const pendingSelectedId = ref<number>() // 待回显编号
const queryParams = reactive<MesMdWorkstationPageReqVO>({
  code: undefined,
  name: undefined,
})
const canClear = computed(() => Boolean(selected.value || selectedItem.value || props.modelValue != null))

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getWorkstationPage({
      ...queryParams,
      pageNo,
      pageSize,
      status: CommonStatusEnum.ENABLE,
    })
    if (pendingSelectedId.value != null && !selected.value) {
      const item = data.list.find(item => item.id === pendingSelectedId.value)
      if (item) {
        selectedItem.value = item
        selected.value = item
        pendingSelectedId.value = undefined
      }
    }
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 打开选择器 */
async function open(currentId?: number) {
  if (props.disabled) {
    return
  }
  const selectedId = currentId ?? props.modelValue
  visible.value = true
  selected.value = selectedItem.value?.id === selectedId ? selectedItem.value : undefined
  if (selectedId == null) {
    selectedItem.value = undefined
  }
  pendingSelectedId.value = selectedId
  handleRefresh()
  if (selectedId != null && !selected.value) {
    const item = await resolveItemById(selectedId)
    if (item && pendingSelectedId.value === selectedId && !selected.value) {
      selectedItem.value = item
      selected.value = item
      pendingSelectedId.value = undefined
    }
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 根据编号加载工作站回显 */
async function resolveItemById(id?: number) {
  if (id == null) {
    return undefined
  }
  if (selectedItem.value?.id === id) {
    return selectedItem.value
  }
  try {
    return await getWorkstation(id)
  } catch {
    return undefined
  }
}

/** 选择工作站 */
function handleSelect(item: MesMdWorkstationRespVO) {
  selected.value = item
  pendingSelectedId.value = undefined
}

/** 搜索列表 */
function handleQuery() {
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryParams.code = undefined
  queryParams.name = undefined
  handleRefresh()
}

/** 取消选择 */
function handleCancel() {
  pendingSelectedId.value = undefined
  visible.value = false
}

/** 清空选择 */
function handleClear() {
  selected.value = undefined
  selectedItem.value = undefined
  pendingSelectedId.value = undefined
  emit('update:modelValue', undefined)
  emit('change', undefined)
  emit('clear')
  visible.value = false
}

/** 确认选择 */
function handleConfirm() {
  if (!selected.value) {
    return
  }
  selectedItem.value = selected.value
  emit('update:modelValue', selected.value.id)
  emit('change', selected.value)
  emit('confirm', selected.value)
  visible.value = false
}

/** 同步外部绑定值 */
watch(
  () => props.modelValue,
  async (value) => {
    const item = await resolveItemById(value)
    if (props.modelValue === value) {
      selectedItem.value = item
    }
  },
  { immediate: true },
)

defineExpose({ open, clear: handleClear, selectedItem })
</script>

<template>
  <wd-popup
    v-model="visible"
    position="bottom"
    safe-area-inset-bottom
    custom-style="height: 80vh; border-radius: 24rpx 24rpx 0 0;"
  >
    <view class="h-full flex flex-col bg-[#f5f5f5]">
      <!-- 顶部操作 -->
      <view class="flex items-center justify-between bg-white px-24rpx py-20rpx">
        <view class="flex items-center gap-12rpx">
          <wd-button variant="plain" size="small" @click="handleCancel">
            取消
          </wd-button>
          <wd-button v-if="props.clearable" variant="plain" size="small" :disabled="!canClear" @click="handleClear">
            清空
          </wd-button>
        </view>
        <view class="text-32rpx text-[#333] font-semibold">
          选择工作站
        </view>
        <wd-button size="small" type="primary" :disabled="!selected" @click="handleConfirm">
          确定
        </wd-button>
      </view>

      <!-- 搜索区域 -->
      <view class="bg-white px-24rpx pb-20rpx">
        <wd-input v-model="queryParams.code" placeholder="工作站编码" clearable />
        <wd-input v-model="queryParams.name" placeholder="工作站名称" clearable class="mt-12rpx" />
        <view class="mt-16rpx flex gap-16rpx">
          <wd-button class="flex-1" variant="plain" @click="handleReset">
            重置
          </wd-button>
          <wd-button class="flex-1" type="primary" @click="handleQuery">
            搜索
          </wd-button>
        </view>
      </view>

      <!-- 工作站列表 -->
      <z-paging
        ref="pagingRef"
        v-model="list"
        :fixed="false"
        class="min-h-0 flex-1"
        :default-page-size="20"
        :refresher-enabled="true"
        :inside-more="true"
        :loading-more-default-as-loading="true"
        empty-view-text="暂无可选工作站"
        @query="queryList"
      >
        <view class="p-24rpx">
          <view
            v-for="item in list"
            :key="item.id"
            class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
            :class="selected?.id === item.id ? 'ring-2 ring-[#1677ff]' : ''"
            @click="handleSelect(item)"
          >
            <view class="mb-12rpx flex items-start justify-between gap-16rpx">
              <view class="min-w-0 flex-1">
                <view class="truncate text-30rpx text-[#333] font-semibold">
                  {{ item.name || '-' }}
                </view>
                <view class="mt-4rpx text-24rpx text-[#999]">
                  {{ item.code || '-' }}
                </view>
              </view>
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </view>
            <view class="text-26rpx text-[#666] space-y-6rpx">
              <view>车间：{{ item.workshopName || '-' }}</view>
              <view>工序：{{ item.processName || '-' }}</view>
              <view>地点：{{ item.address || '-' }}</view>
            </view>
          </view>
        </view>
      </z-paging>
    </view>
  </wd-popup>
</template>
