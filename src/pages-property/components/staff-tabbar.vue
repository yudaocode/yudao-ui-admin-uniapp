<script lang="ts" setup>
import type { RoleTab, TabAction } from '../config/roles'
import { computed } from 'vue'
import { ROLE_CONFIGS, ROLE_HOME_PATH } from '../config/roles'
import { currentRole } from '../store'

const props = defineProps<{
  tabs?: RoleTab[]
  activeIndex?: number
  activeAction?: TabAction
  unreadCount?: number
}>()

const resolvedTabs = computed(() => props.tabs ?? ROLE_CONFIGS[currentRole.value].tabs)

function isTabActive(tab: RoleTab, index: number): boolean {
  if (props.activeAction)
    return tab.action === props.activeAction
  return index === props.activeIndex
}

function defaultUrlForAction(action: Exclude<TabAction, 'message' | 'mine'>): string {
  switch (action) {
    case 'home':
      return ROLE_HOME_PATH
    case 'orders':
      return '/pages-property/orders/index'
    case 'finance':
      return '/pages-property/finance/index'
    case 'inspection':
      return '/pages-property/inspection/index'
    case 'announcement':
      return '/pages-property/announcement/index'
    case 'activity':
      return '/pages-property/activity/index'
  }
}

function onTab(tab: RoleTab, index: number) {
  if (isTabActive(tab, index))
    return
  if (tab.action === 'message') {
    uni.switchTab({ url: '/pages/message/index' })
    return
  }
  if (tab.action === 'mine') {
    uni.switchTab({ url: '/pages/user/index' })
    return
  }
  uni.redirectTo({ url: tab.url || defaultUrlForAction(tab.action) })
}
</script>

<template>
  <view class="staff-tabbar">
    <view class="bar">
      <view
        v-for="(tab, i) in resolvedTabs"
        :key="`${tab.action}-${tab.label}`"
        class="tab"
        :class="{ active: isTabActive(tab, i) }"
        @click="onTab(tab, i)"
      >
        <view class="icon-wrap">
          <view v-if="isTabActive(tab, i)" class="icon-bg" />
          <view class="icon" :class="tab.icon" />
          <view v-if="tab.action === 'message' && (unreadCount ?? 0) > 0" class="badge">
            {{ (unreadCount ?? 0) > 99 ? '99+' : unreadCount }}
          </view>
        </view>
        <text class="label">{{ tab.label }}</text>
      </view>
    </view>
    <view class="safe" />
  </view>
</template>

<style lang="scss" scoped>
.staff-tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 100;
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 -4rpx 20rpx rgba(15, 23, 42, 0.05);
}

.bar {
  height: 112rpx;
  display: flex;
  border-top: 2rpx solid #e2e8f0;
  padding: 12rpx 16rpx 0;
}

.tab {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
  color: #64748b;
}

.icon-wrap {
  position: relative;
  width: 52rpx;
  height: 44rpx;
  display: flex;
  justify-content: center;
  align-items: center;
}

.icon-bg {
  position: absolute;
  left: -16rpx;
  right: -16rpx;
  top: -6rpx;
  bottom: -6rpx;
  background: #eff6ff;
  border-radius: 14rpx;
}

.icon {
  position: relative;
  width: 40rpx;
  height: 40rpx;
}

.badge {
  position: absolute;
  right: -14rpx;
  top: -8rpx;
  background: #dc2626;
  color: #ffffff;
  min-width: 28rpx;
  height: 28rpx;
  border: 2rpx solid #ffffff;
  border-radius: 999rpx;
  font-size: 20rpx;
  line-height: 24rpx;
  text-align: center;
  padding: 0 6rpx;
  box-sizing: border-box;
}

.label {
  font-size: 22rpx;
  line-height: 32rpx;
}

.tab.active {
  color: #1e40af;

  .label {
    font-weight: 600;
  }
}

.safe {
  padding-bottom: env(safe-area-inset-bottom);
}
</style>
