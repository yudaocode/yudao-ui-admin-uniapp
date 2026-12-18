import type { MenuModule } from '../types'

const menu: MenuModule = {
  order: 120,
  key: 'wms',
  name: 'WMS 系统',
  subGroups: [
    {
      key: 'overview',
      name: '概览',
      menus: [
        {
          key: 'wmsHome',
          name: 'WMS 首页',
          icon: 'dashboard',
          iconColor: '#1677ff',
          url: '/pages-statistics/wms/home/index',
          permission: 'wms:home:query',
        },
      ],
    },
    {
      key: 'master',
      name: '基础数据',
      menus: [
        {
          key: 'wmsWarehouse',
          name: '仓库管理',
          icon: 'home',
          iconColor: '#13c2c2',
          url: '/pages-wms/md/warehouse/index',
          permission: 'wms:warehouse:query',
        },
        {
          key: 'wmsMerchant',
          name: '往来企业',
          icon: 'user-group',
          iconColor: '#52c41a',
          url: '/pages-wms/md/merchant/index',
          permission: 'wms:merchant:query',
        },
        {
          key: 'wmsItemCategory',
          name: '商品分类',
          icon: 'folder',
          iconColor: '#faad14',
          url: '/pages-wms/md/item/category/index',
          permission: 'wms:item-category:query',
        },
        {
          key: 'wmsItemBrand',
          name: '商品品牌',
          icon: 'store',
          iconColor: '#fa8c16',
          url: '/pages-wms/md/item/brand/index',
          permission: 'wms:item-brand:query',
        },
        {
          key: 'wmsItem',
          name: '商品管理',
          icon: 'archive',
          iconColor: '#f5222d',
          url: '/pages-wms/md/item/index',
          permission: 'wms:item:query',
        },
      ],
    },
    {
      key: 'stock',
      name: '库存管理',
      menus: [
        {
          key: 'wmsInventory',
          name: '库存统计',
          icon: 'dashboard',
          iconColor: '#722ed1',
          url: '/pages-wms/inventory/index',
          permission: 'wms:inventory:query',
        },
        {
          key: 'wmsInventoryHistory',
          name: '库存流水',
          icon: 'list',
          iconColor: '#9254de',
          url: '/pages-wms/inventory/history/index',
          permission: 'wms:inventory-history:query',
        },
      ],
    },
    {
      key: 'order',
      name: '单据',
      menus: [
        {
          key: 'wmsReceiptOrder',
          name: '入库管理',
          icon: 'download',
          iconColor: '#36cfc9',
          url: '/pages-wms/order/receipt/index',
          permission: 'wms:receipt-order:query',
        },
        {
          key: 'wmsShipmentOrder',
          name: '出库管理',
          icon: 'upload',
          iconColor: '#13c2c2',
          url: '/pages-wms/order/shipment/index',
          permission: 'wms:shipment-order:query',
        },
        {
          key: 'wmsMovementOrder',
          name: '移库管理',
          icon: 'swap',
          iconColor: '#5cdbd3',
          url: '/pages-wms/order/movement/index',
          permission: 'wms:movement-order:query',
        },
        {
          key: 'wmsCheckOrder',
          name: '盘库管理',
          icon: 'check-circle',
          iconColor: '#87e8de',
          url: '/pages-wms/order/check/index',
          permission: 'wms:check-order:query',
        },
      ],
    },
  ],
}

export default menu
