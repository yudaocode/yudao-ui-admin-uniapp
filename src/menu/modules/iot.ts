import type { MenuModule } from '../types'

const menu: MenuModule = {
  order: 180,
  key: 'iot',
  name: 'IoT 物联网',
  subGroups: [
    {
      key: 'home',
      name: 'IoT 首页',
      menus: [
        {
          key: 'iotHome',
          name: 'IoT 首页',
          icon: 'dashboard',
          iconColor: '#1677ff',
          url: '/pages-statistics/iot/home/index',
        },
      ],
    },
    {
      key: 'device',
      name: '设备接入',
      menus: [
        {
          key: 'iotProduct',
          name: '产品管理',
          icon: 'apps',
          iconColor: '#2f54eb',
          url: '/pages-iot/product/product/index',
          permission: 'iot:product:query',
        },
        {
          key: 'iotDevice',
          name: '设备管理',
          icon: 'wifi',
          iconColor: '#52c41a',
          url: '/pages-iot/device/device/index',
          permission: 'iot:device:query',
        },
        {
          key: 'iotProductCategory',
          name: '产品分类',
          icon: 'folder',
          iconColor: '#13c2c2',
          url: '/pages-iot/product/category/index',
          permission: 'iot:product-category:query',
        },
        {
          key: 'iotDeviceGroup',
          name: '设备分组',
          icon: 'folder',
          iconColor: '#73d13d',
          url: '/pages-iot/device/group/index',
          permission: 'iot:device-group:query',
        },
        {
          key: 'iotThingModel',
          name: '产品物模型',
          icon: 'list',
          iconColor: '#722ed1',
          url: '/pages-iot/thing-model/index',
          permission: 'iot:thing-model:query',
        },
      ],
    },
    {
      key: 'rule',
      name: '规则引擎',
      menus: [
        {
          key: 'iotSceneRule',
          name: '场景联动',
          icon: 'sound',
          iconColor: '#5cdbd3',
          url: '/pages-iot/rule/scene/index',
          permissions: ['iot:scene-rule:query', 'iot:rule-scene:query'],
        },
        {
          key: 'iotDataFlow',
          name: '数据流转',
          icon: 'link',
          iconColor: '#eb2f96',
          url: '/pages-iot/rule/data/index',
          permissions: ['iot:data-sink:query', 'iot:data-rule:query'],
        },
      ],
    },
    {
      key: 'alert',
      name: '告警中心',
      menus: [
        {
          key: 'iotAlertConfig',
          name: '告警配置',
          icon: 'notification',
          iconColor: '#fa8c16',
          url: '/pages-iot/alert/config/index',
          permission: 'iot:alert-config:query',
        },
        {
          key: 'iotAlertRecord',
          name: '告警记录',
          icon: 'exclamation-circle',
          iconColor: '#f5222d',
          url: '/pages-iot/alert/record/index',
          permission: 'iot:alert-record:query',
        },
      ],
    },
    {
      key: 'operation',
      name: '运维管理',
      menus: [
        {
          key: 'iotOtaFirmware',
          name: 'OTA 固件',
          icon: 'upload',
          iconColor: '#faad14',
          url: '/pages-iot/ota/firmware/index',
          permission: 'iot:ota-firmware:query',
        },
      ],
    },
  ],
}

export default menu
