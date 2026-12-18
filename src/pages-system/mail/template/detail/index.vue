<!-- 邮件模板详情页 -->
<script lang="ts" setup>
import type { MailAccountSimpleRespVO } from '@/api/system/mail/account'
import type { MailTemplateRespVO } from '@/api/system/mail/template'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleMailAccountList } from '@/api/system/mail/account'
import { deleteMailTemplate, getMailTemplate } from '@/api/system/mail/template'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import SendForm from './modules/send-form.vue'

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
const detailData = ref<MailTemplateRespVO>()
const deleting = ref(false)
const sendVisible = ref(false) // 发送测试邮件弹窗显示状态
const accountList = ref<MailAccountSimpleRespVO[]>([]) // 邮箱账号名称映射

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-system/mail/index')
}

/** 加载邮箱账号列表 */
async function loadAccountList() {
  try {
    accountList.value = await getSimpleMailAccountList()
  } catch {
    // 账号名称加载失败时退回显示账号编号，不影响详情加载
    accountList.value = []
  }
}

/** 获取邮箱账号名称 */
function getAccountMail(accountId?: number) {
  return accountList.value.find(item => item.id === accountId)?.mail
}

/** 加载邮件模板详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getMailTemplate(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑邮件模板 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-system/mail/template/form/index?id=${id}`,
  })
}

/** 删除邮件模板 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该邮件模板吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteMailTemplate(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('system:mail-template:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 打开发送测试邮件弹窗 */
function handleSendTest() {
  sendVisible.value = true
}

/** 初始化 */
onMounted(async () => {
  uni.$on('system:mail-template:reload', getDetail)
  await loadAccountList()
  await getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('system:mail-template:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="邮件模板详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="模板编号" :value="detailData?.id" />
        <wd-cell title="模板名称" :value="detailData?.name" />
        <wd-cell title="模板编码" :value="detailData?.code" />
        <wd-cell title="邮箱账号" :value="getAccountMail(detailData?.accountId) || detailData?.accountId" />
        <wd-cell title="发送人名称" :value="detailData?.nickname" />
        <wd-cell title="模板标题" :value="detailData?.title" />
        <wd-cell title="开启状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="detailData?.status" />
        </wd-cell>
        <wd-cell title="模板内容">
          <rich-text :nodes="detailData?.content" />
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>
    </view>

    <!-- 发送测试邮件弹窗 -->
    <SendForm v-model="sendVisible" :template="detailData" />

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['system:mail-template:send-mail'])"
          class="flex-1" type="primary" @click="handleSendTest"
        >
          测试
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['system:mail-template:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['system:mail-template:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
