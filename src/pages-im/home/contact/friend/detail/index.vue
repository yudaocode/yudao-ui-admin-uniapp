<!-- IM 用户资料详情页 -->
<script lang="ts" setup>
import type { UserSimpleRespVO } from '@/api/system/user'
import type { UserInfoRelation } from './modules/user-info.vue'
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { getSimpleUser } from '@/api/system/user'
import { buildConversationMessageUrl } from '@/pages-im/utils/conversation'
import { getFriendDisplayName } from '@/pages-im/utils/user'
import { ImConversationType, ImFriendAddSource, ImRtcCallMediaType } from '@/pages-im/utils/constants'
import { useUserStore } from '@/store/user'
import { delay, navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'
import { useImRtc } from '../../../composables/use-im-rtc'
import { useFriendStore } from '../../../store/friend-store'
import { useImRuntimeStore } from '../../../store/runtime-store'
import UserInfo from './modules/user-info.vue'

const props = defineProps<{
  friendUserId?: number | string
  source?: number | string
  sourceExtra?: string
}>()

definePage({ style: { navigationBarTitleText: '', navigationStyle: 'custom' } })

const friendStore = useFriendStore()
const user = ref<UserSimpleRespVO | null>(null)
const relation = ref<UserInfoRelation | null>(null)
const loading = ref(false)
const callActionVisible = ref(false)
const callActions = [
  { name: '语音通话', value: ImRtcCallMediaType.VOICE },
  { name: '视频通话', value: ImRtcCallMediaType.VIDEO },
]
const { start: startRtcCall } = useImRtc()
const friendUserId = computed(() => parseId(props.friendUserId) as number) // 目标用户编号
const addSource = computed(() => Number(props.source || ImFriendAddSource.SEARCH))
const addSourceExtra = computed(() => {
  if (!props.sourceExtra) {
    return undefined
  }
  try {
    return decodeURIComponent(props.sourceExtra)
  } catch {
    return props.sourceExtra
  }
}) // 已解码的添加来源扩展信息
const friend = computed(() => friendStore.isActiveFriend(friendUserId.value)
  ? friendStore.getFriend(friendUserId.value)
  : undefined)
const displayName = computed(() => friend.value ? getFriendDisplayName(friend.value) : user.value?.nickname || '')

/** 加载用户关系和资料 */
async function loadUserInfo() {
  const targetId = friendUserId.value
  if (!targetId || !await useImRuntimeStore().ensure()) {
    return
  }
  const currentUserId = useUserStore().userInfo.userId
  loading.value = true
  try {
    await friendStore.fetchFriendList(true)
    const initialRelation: UserInfoRelation = targetId === currentUserId
      ? 'self'
      : friendStore.isActiveFriend(targetId) ? 'friend' : 'stranger'
    if (initialRelation === 'friend') {
      await friendStore.fetchFriendInfo(targetId)
    }
    const nextUser = await getSimpleUser(targetId)
    const nextRelation: UserInfoRelation = targetId === currentUserId
      ? 'self'
      : friendStore.isActiveFriend(targetId) ? 'friend' : 'stranger'
    user.value = nextUser
    relation.value = nextRelation
  } finally {
    loading.value = false
  }
}

/** 返回联系人页 */
function handleBack() {
  navigateBackPlus('/pages-im/home/contact/index')
}

/** 打开聊天设置 */
function goSetting() {
  uni.navigateTo({ url: `/pages-im/home/contact/friend/setting/index?friendUserId=${friendUserId.value}` })
}

/** 发消息 */
function sendMessage() {
  uni.navigateTo({ url: buildConversationMessageUrl({ type: ImConversationType.PRIVATE, targetId: friendUserId.value }) })
}

/** 打开好友申请 */
function openFriendApply(target: UserSimpleRespVO, source: number, sourceExtra?: string) {
  const extra = sourceExtra ? `&sourceExtra=${encodeURIComponent(sourceExtra)}` : ''
  uni.navigateTo({ url: `/pages-im/home/contact/friend/apply/index?toUserId=${target.id}&source=${source}${extra}` })
}

/** 删除后返回 */
function handleDeleted() {
  delay(handleBack)
}

/** 发起指定方式的通话 */
function handleCallAction({ item }: { item: { value: number } }) {
  startRtcCall({ conversationType: ImConversationType.PRIVATE, mediaType: item.value, inviteeIds: [friendUserId.value] })
}

/** 初始化 */
onShow(() => {
  void loadUserInfo().catch(error => console.warn('[IM friend detail] 加载失败', error))
})
</script>

<template>
  <view class="yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar title="" placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-26rpx pl-4rpx">
          <wd-icon name="arrow-left" size="38rpx" color="#333" @click="handleBack" />
          <wd-icon v-if="relation === 'friend'" name="more" size="42rpx" color="#333" @click="goSetting" />
        </view>
      </template>
    </wd-navbar>

    <!-- 用户资料 -->
    <scroll-view class="min-h-0 flex-1" scroll-y>
      <UserInfo
        v-if="user && relation"
        :user="user"
        :relation="relation"
        :display-name="displayName"
        :add-source="addSource"
        :add-source-extra="addSourceExtra"
        @chat="sendMessage"
        @deleted="handleDeleted"
        @add-friend="openFriendApply"
      />
      <view v-else-if="loading" class="py-80rpx">
        <wd-loading />
      </view>
      <view v-else class="py-80rpx">
        <wd-empty tip="用户资料加载失败">
          <wd-button size="small" @click="loadUserInfo">
            重新加载
          </wd-button>
        </wd-empty>
      </view>
      <view v-if="relation === 'friend'" class="mt-20rpx bg-white">
        <view class="flex items-center justify-center gap-12rpx py-30rpx text-32rpx text-[#576b95]" @click="callActionVisible = true">
          <wd-icon name="phone" size="40rpx" />音视频通话
        </view>
      </view>
    </scroll-view>
    <wd-action-sheet v-model="callActionVisible" :actions="callActions" @select="handleCallAction" />
  </view>
</template>
