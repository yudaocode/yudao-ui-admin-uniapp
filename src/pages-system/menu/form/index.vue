<!-- 菜单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MenuSaveReqVO } from '@/api/system/menu'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createMenu, getMenu, updateMenu } from '@/api/system/menu'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE, SystemMenuTypeEnum } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

import MenuFormPicker from './modules/menu-form-picker.vue'

const props = defineProps<{
  id?: string
  parentId?: string
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}菜单`)
const formData = ref<MenuSaveReqVO>({
  id: undefined,
  name: '',
  permission: '',
  type: SystemMenuTypeEnum.DIR,
  sort: 0,
  parentId: parseId(props.parentId) ?? 0,
  path: '',
  icon: '',
  component: '',
  componentName: '',
  status: CommonStatusEnum.ENABLE,
  visible: true,
  keepAlive: true,
  alwaysShow: true,
})
const formLoading = ref(false)
const formSchema = createFormSchema({
  name: [{ required: true, message: '菜单名称不能为空' }, { max: 50, message: '菜单名称长度不能超过 50 个字符' }],
  type: [{ required: true, message: '菜单类型不能为空' }],
  path: [
    { required: m => m?.type !== SystemMenuTypeEnum.BUTTON, message: '路由地址不能为空' },
    { max: 200, message: '路由地址长度不能超过 200 个字符' },
  ],
  sort: [{ required: true, message: '显示排序不能为空' }],
  status: [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/menu/index')
}

/** 切换菜单类型时，清空该类型不需要的字段 */
function handleTypeChange() {
  if (formData.value.type === SystemMenuTypeEnum.BUTTON) {
    formData.value.path = ''
    formData.value.component = ''
    formData.value.componentName = ''
    formData.value.icon = ''
  } else if (formData.value.type === SystemMenuTypeEnum.DIR) {
    formData.value.component = ''
    formData.value.componentName = ''
    formData.value.permission = ''
  }
}

/** 加载菜单详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getMenu(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  // 校验路由地址
  if (formData.value.type !== SystemMenuTypeEnum.BUTTON) {
    const path = formData.value.path
    const isExternal = /^(?:https?:|mailto:|tel:)/.test(path)
    if (!isExternal) {
      if (formData.value.parentId === 0 && path.charAt(0) !== '/') {
        toast.error('路径必须以 / 开头')
        return
      } else if (formData.value.parentId !== 0 && path.charAt(0) === '/') {
        toast.error('路径不能以 / 开头')
        return
      }
    }
  }

  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateMenu(formData.value)
      toast.success('修改成功')
    } else {
      await createMenu(formData.value)
      toast.success('新增成功')
    }
    // 通知列表刷新并返回
    uni.$emit('system:menu:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <wd-cell-group border>
          <MenuFormPicker v-model="formData.parentId" />
          <wd-form-item title="菜单类型" title-width="180rpx" prop="type">
            <wd-radio-group v-model="formData.type" type="button" @change="handleTypeChange">
              <wd-radio v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_MENU_TYPE)" :key="dict.value" :value="dict.value">
                {{ dict.label }}
              </wd-radio>
            </wd-radio-group>
          </wd-form-item>
          <wd-form-item title="菜单名称" title-width="180rpx" prop="name">
            <wd-input
              v-model="formData.name"
              clearable
              placeholder="请输入菜单名称"
            />
          </wd-form-item>
          <wd-form-item v-if="formData.type !== SystemMenuTypeEnum.BUTTON" title="菜单图标" title-width="180rpx">
            <wd-input
              v-model="formData.icon"
              clearable
              placeholder="请输入菜单图标"
            />
          </wd-form-item>
          <wd-form-item v-if="formData.type !== SystemMenuTypeEnum.BUTTON" title="路由地址" title-width="180rpx" prop="path">
            <wd-input
              v-model="formData.path"
              clearable
              placeholder="请输入路由地址"
            />
          </wd-form-item>
          <wd-form-item v-if="formData.type === SystemMenuTypeEnum.MENU" title="组件路径" title-width="180rpx">
            <wd-input
              v-model="formData.component"
              clearable
              placeholder="例如：system/user/index"
            />
          </wd-form-item>
          <wd-form-item v-if="formData.type === SystemMenuTypeEnum.MENU" title="组件名称" title-width="180rpx">
            <wd-input
              v-model="formData.componentName"
              clearable
              placeholder="例如：SystemUser"
            />
          </wd-form-item>
          <wd-form-item v-if="formData.type !== SystemMenuTypeEnum.DIR" title="权限标识" title-width="180rpx">
            <wd-input
              v-model="formData.permission"
              clearable
              placeholder="请输入权限标识"
            />
          </wd-form-item>
          <wd-form-item title="显示排序" title-width="180rpx" prop="sort" center>
            <wd-input-number
              v-model="formData.sort"
              :min="0"
            />
          </wd-form-item>
          <wd-form-item title="菜单状态" title-width="180rpx" prop="status" center>
            <wd-switch
              v-model="formData.status"
              :active-value="CommonStatusEnum.ENABLE"
              :inactive-value="CommonStatusEnum.DISABLE"
            />
          </wd-form-item>
          <wd-cell v-if="formData.type !== SystemMenuTypeEnum.BUTTON" title="显示状态" title-width="180rpx" center>
            <wd-switch
              v-model="formData.visible"
              :active-value="true"
              :inactive-value="false"
            />
          </wd-cell>
          <wd-cell v-if="formData.type !== SystemMenuTypeEnum.BUTTON" title="总是显示" title-width="180rpx" center>
            <wd-switch
              v-model="formData.alwaysShow"
              :active-value="true"
              :inactive-value="false"
            />
          </wd-cell>
          <wd-cell v-if="formData.type === SystemMenuTypeEnum.MENU" title="缓存状态" title-width="180rpx" center>
            <wd-switch
              v-model="formData.keepAlive"
              :active-value="true"
              :inactive-value="false"
            />
          </wd-cell>
        </wd-cell-group>
      </wd-form>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button
        type="primary"
        block
        :loading="formLoading"
        @click="handleSubmit"
      >
        保存
      </wd-button>
    </view>
  </view>
</template>
