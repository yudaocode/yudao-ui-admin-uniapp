<!-- 菜单详情页 -->
<script lang="ts" setup>
import type { MenuRespVO, MenuSimpleRespVO } from '@/api/system/menu'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteMenu, getMenu, getSimpleMenuList } from '@/api/system/menu'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, SystemMenuTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<MenuRespVO>()
const deleting = ref(false)
const parentMenuName = ref<string>() // 上级菜单名称链

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/menu/index')
}

/** 获取上级菜单名称链，如“系统管理 / 用户管理” */
function getParentMenuName(menuList: MenuSimpleRespVO[], parentId: number) {
  const menuMap = new Map<number, MenuSimpleRespVO>()
  menuList.forEach((item) => {
    if (item.id !== undefined) {
      menuMap.set(item.id, item)
    }
  })

  // 通过 parentId 逐级查找父菜单，构建名称链
  const names: string[] = []
  const visitedIds = new Set<number>()
  let currentParentId = parentId
  while (currentParentId && !visitedIds.has(currentParentId)) {
    visitedIds.add(currentParentId)
    const parent = menuMap.get(currentParentId)
    if (!parent) {
      break
    }
    names.unshift(parent.name)
    currentParentId = parent.parentId
  }
  return names.length > 0 ? names.join(' / ') : undefined
}

/** 加载菜单详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getMenu(id)
    // 加载上级菜单名称
    const parentId = detailData.value.parentId
    if (parentId === 0) {
      parentMenuName.value = '主类目'
    } else {
      const menuList = await getSimpleMenuList()
      parentMenuName.value = getParentMenuName(menuList, parentId)
    }
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑菜单 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-system/menu/form/index?id=${id}`,
  })
}

/** 删除菜单 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该菜单吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteMenu(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('system:menu:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  uni.$on('system:menu:reload', getDetail)
  await getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('system:menu:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="菜单详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="菜单名称" :value="detailData?.name" />
        <wd-cell title="菜单类型">
          <dict-tag :type="DICT_TYPE.SYSTEM_MENU_TYPE" :value="detailData?.type" />
        </wd-cell>
        <wd-cell title="上级菜单" :value="parentMenuName" />
        <wd-cell title="显示排序" :value="detailData?.sort" />
        <wd-cell title="路由地址" :value="detailData?.path" />
        <wd-cell v-if="detailData?.type === SystemMenuTypeEnum.MENU" title="组件路径" :value="detailData?.component" />
        <wd-cell v-if="detailData?.type === SystemMenuTypeEnum.MENU" title="组件名称" :value="detailData?.componentName" />
        <wd-cell v-if="detailData?.type !== SystemMenuTypeEnum.DIR" title="权限标识" :value="detailData?.permission" />
        <wd-cell title="菜单状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell v-if="detailData?.type !== SystemMenuTypeEnum.BUTTON" title="显示状态">
          <wd-tag v-if="detailData?.visible" type="success" variant="plain">
            显示
          </wd-tag>
          <wd-tag v-else type="warning" variant="plain">
            隐藏
          </wd-tag>
        </wd-cell>
        <wd-cell v-if="detailData?.type === SystemMenuTypeEnum.MENU" title="缓存状态">
          <wd-tag v-if="detailData?.keepAlive" type="success" variant="plain">
            缓存
          </wd-tag>
          <wd-tag v-else type="default" variant="plain">
            不缓存
          </wd-tag>
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['system:menu:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['system:menu:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
