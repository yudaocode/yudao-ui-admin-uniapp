<!-- 字典管理页 -->
<script lang="ts" setup>
import { computed, ref } from 'vue'

import { navigateBackPlus } from '@/utils'

import DataList from './modules/data-list.vue'
import TypeList from './modules/type-list.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const tabTypes: string[] = ['type', 'data'] // 标签页顺序
const tabIndex = ref(0) // 当前标签页下标
const tabType = computed<string>(() => tabTypes[tabIndex.value]) // 当前标签页类型
const selectedDictType = ref<string>() // 选中的字典类型

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 切换标签页 */
function handleTabChange({ index }: { index: number }) {
  tabIndex.value = index
}

/** 选择字典类型并切换到字典数据 */
function handleTypeSelect(dictType: string) {
  selectedDictType.value = dictType
  tabIndex.value = 1
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="字典管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 标签页 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" shrink @change="handleTabChange">
        <wd-tab title="字典类型" />
        <wd-tab title="字典数据" />
      </wd-tabs>
    </view>
    <!-- 列表 -->
    <TypeList v-if="tabType === 'type'" class="min-h-0 flex-1" @select="handleTypeSelect" />
    <DataList v-if="tabType === 'data'" :dict-type="selectedDictType" class="min-h-0 flex-1" />
  </view>
</template>
