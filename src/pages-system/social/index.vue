<!-- 三方用户管理页 -->
<script lang="ts" setup>
import { computed, ref } from 'vue'

import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'

import ClientList from './modules/client-list.vue'
import UserList from './modules/user-list.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const tabTypes: string[] = ['client', 'user'] // tab 对应的列表类型
const tabIndex = ref(0) // 当前 tab 下标
const tabType = computed<string>(() => tabTypes[tabIndex.value]) // 当前列表类型

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 切换 tab */
function handleTabChange({ index }: { index: number }) {
  tabIndex.value = index
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="三方用户管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- tab 切换 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" shrink @change="handleTabChange">
        <wd-tab title="三方应用" />
        <wd-tab v-if="hasAccessByCodes(['system:social-user:query'])" title="三方用户" />
      </wd-tabs>
    </view>

    <!-- 列表 -->
    <ClientList v-if="tabType === 'client'" class="min-h-0 flex-1" />
    <UserList v-if="tabType === 'user' && hasAccessByCodes(['system:social-user:query'])" class="min-h-0 flex-1" />
  </view>
</template>
