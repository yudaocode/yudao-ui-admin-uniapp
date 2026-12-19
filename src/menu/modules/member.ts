import type { MenuModule } from '../types'

const menu: MenuModule = {
  order: 60,
  key: 'member',
  name: '会员中心',
  subGroups: [
    {
      key: 'manage',
      name: '会员管理',
      menus: [
        {
          key: 'memberUser',
          name: '会员管理',
          icon: 'user',
          iconColor: '#1890ff',
          url: '/pages-member/user/index',
          permission: 'member:user:query',
        },
        {
          key: 'memberTag',
          name: '会员标签',
          icon: 'tag',
          iconColor: '#52c41a',
          url: '/pages-member/tag/index',
          permission: 'member:tag:query',
        },
        {
          key: 'memberLevel',
          name: '会员等级',
          icon: 'star',
          iconColor: '#faad14',
          url: '/pages-member/level/index',
          permission: 'member:level:query',
        },
        {
          key: 'memberGroup',
          name: '会员分组',
          icon: 'user-group',
          iconColor: '#13c2c2',
          url: '/pages-member/group/index',
          permission: 'member:group:query',
        },
      ],
    },
    {
      key: 'point',
      name: '积分与签到',
      menus: [
        {
          key: 'memberPointRecord',
          name: '会员积分',
          icon: 'star',
          iconColor: '#fa8c16',
          url: '/pages-member/point/record/index',
          permission: 'point:record:query',
        },
        {
          key: 'memberSignInConfig',
          name: '签到规则',
          icon: 'calendar-line',
          iconColor: '#2f54eb',
          url: '/pages-member/signin/config/index',
          permission: 'point:sign-in-config:query',
        },
        {
          key: 'memberSignInRecord',
          name: '签到记录',
          icon: 'calendar-line',
          iconColor: '#722ed1',
          url: '/pages-member/signin/record/index',
          permission: 'point:sign-in-record:query',
        },
        {
          key: 'memberConfig',
          name: '会员配置',
          icon: 'settings',
          iconColor: '#eb2f96',
          url: '/pages-member/config/index',
          permission: 'member:config:query',
        },
      ],
    },
  ],
}

export default menu
