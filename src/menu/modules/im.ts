import type { MenuModule } from '../types'

const menu: MenuModule = {
  order: 190,
  key: 'im',
  name: 'IM 即时通讯',
  subGroups: [
    {
      key: 'overview',
      name: '概览',
      menus: [
        {
          key: 'imHome',
          name: '聊天',
          icon: 'message',
          iconColor: '#1677ff',
          url: '/pages-im/home/conversation/index',
        },
      ],
    },
    {
      key: 'friend',
      name: '私聊管理',
      menus: [
        {
          key: 'imFriend',
          name: '好友列表',
          icon: 'user',
          iconColor: '#1890ff',
          url: '/pages-im/manager/friend/index',
          permission: 'im:manager:friend:query',
        },
        {
          key: 'imFriendRequest',
          name: '好友申请',
          icon: 'user-add',
          iconColor: '#fa8c16',
          url: '/pages-im/manager/friend/request/index',
          permission: 'im:manager:friend-request:query',
        },
        {
          key: 'imPrivateMessage',
          name: '好友消息',
          icon: 'message',
          iconColor: '#722ed1',
          url: '/pages-im/manager/message/private/index',
          permission: 'im:manager:message:query',
        },
      ],
    },
    {
      key: 'group',
      name: '群聊管理',
      menus: [
        {
          key: 'imGroup',
          name: '群聊列表',
          icon: 'user-group',
          iconColor: '#52c41a',
          url: '/pages-im/manager/group/index',
          permission: 'im:manager:group:query',
        },
        {
          key: 'imGroupRequest',
          name: '群聊申请',
          icon: 'user-add',
          iconColor: '#13c2c2',
          url: '/pages-im/manager/group/request/index',
          permission: 'im:manager:group-request:query',
        },
        {
          key: 'imGroupMessage',
          name: '群聊消息',
          icon: 'message',
          iconColor: '#eb2f96',
          url: '/pages-im/manager/message/group/index',
          permission: 'im:manager:message:query',
        },
      ],
    },
    {
      key: 'channel',
      name: '频道管理',
      menus: [
        {
          key: 'imChannel',
          name: '频道列表',
          icon: 'send',
          iconColor: '#2f54eb',
          url: '/pages-im/manager/channel/index',
          permission: 'im:manager:channel:query',
        },
        {
          key: 'imChannelMaterial',
          name: '频道素材',
          icon: 'image',
          iconColor: '#fa541c',
          url: '/pages-im/manager/channel/material/index',
          permission: 'im:manager:channel-material:query',
        },
        {
          key: 'imChannelMessage',
          name: '频道消息',
          icon: 'email',
          iconColor: '#faad14',
          url: '/pages-im/manager/channel/message/index',
          permission: 'im:manager:channel-message:query',
        },
      ],
    },
    {
      key: 'other',
      name: '其他管理',
      menus: [
        {
          key: 'imStatistics',
          name: '数据统计',
          icon: 'dashboard',
          iconColor: '#722ed1',
          url: '/pages-statistics/im/index',
          permission: 'im:manager:statistics:query',
        },
        {
          key: 'imRtc',
          name: '通话记录',
          icon: 'phone',
          iconColor: '#08979c',
          url: '/pages-im/manager/rtc/index',
          permission: 'im:manager:rtc:query',
        },
        {
          key: 'imSensitiveWord',
          name: '敏感词管理',
          icon: 'message-banned',
          iconColor: '#f5222d',
          url: '/pages-im/manager/sensitive-word/index',
          permission: 'im:manager:sensitive-word:query',
        },
        {
          key: 'imFacePack',
          name: '系统表情',
          icon: 'face-smile-fill',
          iconColor: '#9254de',
          url: '/pages-im/manager/face/pack/index',
          permission: 'im:manager:face-pack:query',
        },
        {
          key: 'imFaceUserItem',
          name: '用户表情',
          icon: 'face-meh-fill',
          iconColor: '#36cfc9',
          url: '/pages-im/manager/face/user-item/index',
          permission: 'im:manager:face-user-item:query',
        },
      ],
    },
  ],
}

export default menu
