import type { MenuModule } from '../types'

const menu: MenuModule = {
  order: 30,
  key: 'report',
  name: '报表管理',
  subGroups: [
    {
      key: 'ajreport',
      name: 'AJ 报表',
      menus: [
        {
          key: 'reportAjDocument',
          name: '数据报表',
          icon: 'file',
          iconColor: '#1890ff',
          url: '/pages-report/ajreport/document/index',
          permissions: ['report:aj:document:query', 'report:aj:document:design'],
        },
        {
          key: 'reportAjDashboard',
          name: '数据大屏',
          icon: 'dashboard',
          iconColor: '#722ed1',
          url: '/pages-report/ajreport/dashboard/index',
          permissions: ['report:aj:dashboard:query', 'report:aj:dashboard:design'],
        },
        {
          key: 'reportAjPrint',
          name: '打印模板',
          icon: 'stamp',
          iconColor: '#13c2c2',
          url: '/pages-report/ajreport/print/index',
          permissions: ['report:aj:print:query', 'report:aj:print:design'],
        },
        {
          key: 'reportAjShare',
          name: '报表分享',
          icon: 'share-alt',
          iconColor: '#fa8c16',
          url: '/pages-report/ajreport/share/index',
          permission: 'report:aj:share:query',
        },
        {
          key: 'reportAjDataSet',
          name: '数据集',
          icon: 'code',
          iconColor: '#52c41a',
          url: '/pages-report/ajreport/data-set/index',
          permission: 'report:aj:data-set:query',
        },
        {
          key: 'reportAjDataSource',
          name: '数据源',
          icon: 'storage',
          iconColor: '#2f54eb',
          url: '/pages-report/ajreport/data-source/index',
          permission: 'report:aj:data-source:query',
        },
      ],
    },
  ],
}

export default menu
