import type { MenuModule } from '../types'

const menu: MenuModule = {
  order: 80,
  key: 'mp',
  name: 'MP 公众号管理',
  subGroups: [
    {
      key: 'account',
      name: '账号与粉丝',
      menus: [
        {
          key: 'mpAccount',
          name: '账号管理',
          icon: 'user-group',
          iconColor: '#07c160',
          url: '/pages-mp/account/index',
          permission: 'mp:account:query',
        },
        {
          key: 'mpTag',
          name: '标签管理',
          icon: 'tag',
          iconColor: '#13c2c2',
          url: '/pages-mp/tag/index',
          permission: 'mp:tag:query',
        },
        {
          key: 'mpUser',
          name: '粉丝管理',
          icon: 'user',
          iconColor: '#1890ff',
          url: '/pages-mp/user/index',
          permission: 'mp:user:query',
        },
      ],
    },
    {
      key: 'interact',
      name: '互动管理',
      menus: [
        {
          key: 'mpMenu',
          name: '菜单管理',
          icon: 'settings',
          iconColor: '#2f54eb',
          url: '/pages-mp/menu/index',
          permission: 'mp:menu:query',
        },
        {
          key: 'mpAutoReply',
          name: '自动回复',
          icon: 'reply',
          iconColor: '#722ed1',
          url: '/pages-mp/auto-reply/index',
          permission: 'mp:auto-reply:query',
        },
        {
          key: 'mpMessage',
          name: '消息管理',
          icon: 'email',
          iconColor: '#fa8c16',
          url: '/pages-mp/message/index',
          permission: 'mp:message:query',
        },
        {
          key: 'mpMessageTemplate',
          name: '模版消息',
          icon: 'notification',
          iconColor: '#eb2f96',
          url: '/pages-mp/message-template/index',
          permission: 'mp:message-template:query',
        },
      ],
    },
    {
      key: 'content',
      name: '素材内容',
      menus: [
        {
          key: 'mpMaterial',
          name: '素材管理',
          icon: 'image',
          iconColor: '#52c41a',
          url: '/pages-mp/material/index',
          permission: 'mp:material:query',
        },
        {
          key: 'mpDraft',
          name: '图文草稿箱',
          icon: 'edit',
          iconColor: '#faad14',
          url: '/pages-mp/draft/index',
          permission: 'mp:draft:query',
        },
        {
          key: 'mpFreePublish',
          name: '图文发表记录',
          icon: 'share-alt',
          iconColor: '#36cfc9',
          url: '/pages-mp/free-publish/index',
          permission: 'mp:free-publish:query',
        },
      ],
    },
    {
      key: 'statistics',
      name: '数据统计',
      menus: [
        {
          key: 'mpStatistics',
          name: '数据统计',
          icon: 'dashboard',
          iconColor: '#9254de',
          url: '/pages-statistics/mp/index',
          permission: 'mp:statistics:query',
        },
      ],
    },
  ],
}

export default menu
