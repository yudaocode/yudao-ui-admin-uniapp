<script lang="ts" setup>
import type { AiSessionRespVO } from '@/api/ai/session'

import { computed } from 'vue'

import dayjs from 'dayjs'

import { getNavbarHeight } from '@/utils'
import { formatDate } from '@/utils/date'

/** 会话分组 */
interface SessionGroup {
  key: string
  label: string
  list: AiSessionRespVO[]
}

const props = defineProps<{
  sessionList: AiSessionRespVO[] // 会话列表（我的全部会话）
  loading: boolean // 会话列表加载中
  activeId?: number // 当前选中的会话编号
}>()

const emit = defineEmits<{
  create: [] // 新会话
  select: [session: AiSessionRespVO] // 选中会话
  more: [session: AiSessionRespVO] // 会话操作：置顶、重命名、删除
}>()

const visible = defineModel<boolean>({ default: false })
let headerStyle = '' // 微信小程序的头部内边距，避开状态栏和胶囊
// #ifdef MP-WEIXIN
headerStyle = `padding-top: ${getNavbarHeight()}px;`
// #endif

const groups = computed<SessionGroup[]>(() => {
  const today = dayjs().startOf('day')
  const pinned: AiSessionRespVO[] = []
  const todayList: AiSessionRespVO[] = []
  const yesterdayList: AiSessionRespVO[] = []
  const weekList: AiSessionRespVO[] = []
  const monthList: AiSessionRespVO[] = []
  const monthMap = new Map<string, AiSessionRespVO[]>()
  const sorted = [...props.sessionList].sort(
    (a, b) => dayjs(b.updateTime || b.createTime).valueOf() - dayjs(a.updateTime || a.createTime).valueOf(),
  )
  for (const item of sorted) {
    if (item.pinned) {
      pinned.push(item)
      continue
    }
    const diff = today.diff(dayjs(item.createTime).startOf('day'), 'day')
    if (diff <= 0) {
      todayList.push(item)
    } else if (diff === 1) {
      yesterdayList.push(item)
    } else if (diff < 7) {
      weekList.push(item)
    } else if (diff < 30) {
      monthList.push(item)
    } else {
      const key = formatDate(item.createTime, 'YYYY 年 M 月')
      monthMap.set(key, [...(monthMap.get(key) || []), item])
    }
  }
  const result: SessionGroup[] = [
    { key: 'pinned', label: '置顶', list: pinned },
    { key: 'today', label: '今天', list: todayList },
    { key: 'yesterday', label: '昨天', list: yesterdayList },
    { key: 'week', label: '7 天内', list: weekList },
    { key: 'month', label: '30 天内', list: monthList },
    ...Array.from(monthMap.entries()).map(([label, list]) => ({ key: label, label, list })),
  ]
  return result.filter(group => group.list.length > 0)
}) // 按置顶、创建时间分组；组内按最近活跃倒序
</script>

<template>
  <!-- 会话列表：置顶、今天、昨天、7 天内、30 天内、更早月份分组，标题下标出所属 Agent -->
  <wd-popup v-model="visible" position="left" root-portal custom-style="width: 78vw; height: 100vh;">
    <view class="h-full flex flex-col bg-[#f5f5f5]">
      <view class="flex items-center px-28rpx pb-18rpx pt-[calc(28rpx+env(safe-area-inset-top))]" :style="headerStyle">
        <text class="text-34rpx text-[#333] font-semibold">会话</text>
      </view>
      <scroll-view scroll-y class="min-h-0 flex-1">
        <view class="px-20rpx pb-12rpx">
          <view v-for="group in groups" :key="group.key" class="mb-12rpx">
            <view class="px-12rpx py-10rpx text-22rpx text-[#999] font-medium">
              {{ group.label }}
            </view>
            <view
              v-for="item in group.list"
              :key="item.id"
              class="mb-8rpx flex items-center gap-12rpx rounded-24rpx px-22rpx py-18rpx"
              :class="item.id === activeId ? 'bg-[#e6f4ff]' : 'bg-transparent'"
              @click="emit('select', item)"
            >
              <view class="min-w-0 flex-1">
                <view class="truncate text-28rpx font-medium" :class="item.id === activeId ? 'text-[#1677ff]' : 'text-[#333]'">
                  {{ item.title }}
                </view>
                <view class="mt-6rpx truncate text-22rpx text-[#999]">
                  {{ item.agentName }}
                </view>
              </view>
              <wd-icon v-if="item.pinned" name="star-fill" size="28rpx" color="#fa8c16" />
              <view class="h-56rpx w-56rpx flex shrink-0 items-center justify-center" @click.stop="emit('more', item)">
                <wd-icon name="more" size="30rpx" color="#999" />
              </view>
            </view>
          </view>
          <view v-if="loading && sessionList.length === 0" class="py-80rpx text-center">
            <wd-loading />
          </view>
          <view v-else-if="sessionList.length === 0" class="py-80rpx text-center text-26rpx text-[#999]">
            暂无会话
          </view>
        </view>
      </scroll-view>
      <!-- 新会话 -->
      <view class="shrink-0 border-t border-t-[#eee] border-t-solid bg-white px-20rpx pb-[calc(20rpx+env(safe-area-inset-bottom))] pt-20rpx">
        <wd-button block type="primary" @click="emit('create')">
          新会话
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>
