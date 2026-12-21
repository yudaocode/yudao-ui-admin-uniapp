<!-- 写信和编辑草稿表单 -->
<script lang="ts" setup>
import type { OaMailMessageSaveReqVO } from '@/api/oa/mail'

import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { parseId } from '@/utils/id'
import {
  deleteMailMessage,
  getMailMessageCompose,
  saveMailMessageDraft,
  saveMailMessageDraftWithFiles,
  sendMailMessage,
  sendMailMessageWithFiles,
} from '@/api/oa/mail'
import { navigateBackPlus } from '@/utils'
import { sanitizeRichText } from '@/utils/format'
import { OA_MAIL_COMPOSE_MODE } from '@/utils/constants'

import AddressInput from '../account/components/address-input.vue'

const props = defineProps<{
  accountId?: string // 邮箱账号编号
  mode?: string // 写信方式
  id?: string // 原草稿或原邮件编号
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const dialog = useDialog()
const toast = useToast()
const title = computed(() => formData.value.draftId || props.mode === OA_MAIL_COMPOSE_MODE.DRAFT ? '编辑草稿' : '写信')
const formLoading = ref(false) // 发送中
const savingDraft = ref(false) // 存草稿中
const draftNeedsRefresh = ref(false) // 保存成功后，附件部件路径尚未刷新
const refreshingDraft = ref(false) // 附件回显加载中
const contentText = ref('') // 本次输入的正文纯文本
const quoteContent = ref('') // 回复或转发引用的原文 HTML
const newFiles = ref<File[]>([]) // 本次新增附件，仅 H5 支持
const formData = ref<Partial<OaMailMessageSaveReqVO>>({
  accountId: props.accountId ? parseId(props.accountId) : undefined,
  recipients: [],
  ccs: [],
  subject: '',
  mode: props.mode || OA_MAIL_COMPOSE_MODE.NEW,
}) // 表单数据

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-oa/mail/index')
}

/** 移除不再保留的原附件 */
function handleRemoveAttachment(part: string) {
  formData.value.attachments = formData.value.attachments?.filter(item => item.part !== part)
  formData.value.attachmentParts = formData.value.attachments?.map(item => item.part) || []
}

/** 选择本地附件，仅 H5 支持 */
function handleAddAttachment() {
  // #ifdef H5
  uni.chooseFile({
    count: 5,
    success: (res) => {
      newFiles.value = [...newFiles.value, ...(res.tempFiles as unknown as File[])]
    },
  })
  // #endif
}

/** 纯文本转正文 HTML，回复或转发时拼接原文引用 */
function buildContent() {
  const textHtml = contentText.value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br/>')
  return quoteContent.value ? `${textHtml}<br/>${quoteContent.value}` : textHtml
}

/** 草稿正文 HTML 还原为可编辑纯文本：换行标签转 \n，剥离其余标签并反转义 */
function htmlToEditableText(content: string) {
  return content
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
}

/** 提交数据：附件回显字段不参与提交 */
function buildSubmitData(): Partial<OaMailMessageSaveReqVO> {
  return {
    ...formData.value,
    content: buildContent(),
    attachments: undefined,
  }
}

/** 发送邮件 */
async function handleSend() {
  if (formLoading.value || savingDraft.value || draftNeedsRefresh.value) {
    return
  }
  if (!formData.value.recipients?.length) {
    toast.warning('请填写收件人')
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确认发送这封邮件？' })
  } catch {
    return
  }
  formLoading.value = true
  try {
    const result = newFiles.value.length
      ? await sendMailMessageWithFiles(buildSubmitData(), newFiles.value)
      : await sendMailMessage(buildSubmitData())
    toast.success(result || '发送成功')
    uni.$emit('oa:mail:reload')
    navigateBackPlus('/pages-oa/mail/index')
  } finally {
    formLoading.value = false
  }
}

/** 保存草稿，保留返回编号供后续保存更新同一封草稿 */
async function handleSaveDraft() {
  if (formLoading.value || savingDraft.value || draftNeedsRefresh.value) {
    return
  }
  savingDraft.value = true
  try {
    const draftId = newFiles.value.length
      ? await saveMailMessageDraftWithFiles(buildSubmitData(), newFiles.value)
      : await saveMailMessageDraft(buildSubmitData())
    formData.value.draftId = draftId
    newFiles.value = []
    draftNeedsRefresh.value = true
    uni.$emit('oa:mail:reload')
    await refreshDraftAttachments()
    if (!draftNeedsRefresh.value) {
      toast.success('保存成功')
    }
  } finally {
    savingDraft.value = false
  }
}

/** 回显失败时保留待刷新状态，禁止用过期 MIME 路径再次提交 */
async function refreshDraftAttachments() {
  if (!formData.value.draftId || refreshingDraft.value) {
    return
  }
  refreshingDraft.value = true
  try {
    const draft = await getMailMessageCompose(formData.value.draftId, OA_MAIL_COMPOSE_MODE.DRAFT)
    formData.value.attachments = draft.attachments
    formData.value.attachmentParts = draft.attachmentParts || draft.attachments?.map(item => item.part) || []
    draftNeedsRefresh.value = false
  } catch {
    // 请求层提示错误，保留刷新入口；已保存的草稿不重复上传。
  } finally {
    refreshingDraft.value = false
  }
}

/** 删除草稿 */
async function handleDelete() {
  if (!formData.value.draftId) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确认将这封草稿移至已删除？' })
  } catch {
    return
  }
  formLoading.value = true
  try {
    await deleteMailMessage(formData.value.draftId)
    toast.success('删除成功')
    uni.$emit('oa:mail:reload')
    navigateBackPlus('/pages-oa/mail/index')
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  // 回复、转发或草稿：获取写信预填数据
  if (props.id !== undefined && props.mode && props.mode !== OA_MAIL_COMPOSE_MODE.NEW) {
    const id = parseId(props.id)
    if (!id) {
      return handleBack()
    }
    const data = await getMailMessageCompose(id, props.mode)
    if (props.mode === OA_MAIL_COMPOSE_MODE.DRAFT) {
      // 草稿：原正文回填为可编辑纯文本，不作为只读引用
      contentText.value = htmlToEditableText(data.content || '')
      data.content = ''
    } else {
      // 回复、转发：原文作为引用展示
      quoteContent.value = data.content || ''
      data.content = ''
    }
    formData.value = data
  }
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <view class="min-h-0 flex-1 overflow-auto p-24rpx">
      <!-- 表单区域 -->
      <wd-cell-group border>
        <AddressInput v-model="formData.recipients" label="收件人" required />
        <AddressInput v-model="formData.ccs" label="抄送人" />
        <wd-input
          v-model="formData.subject"
          label="主题"
          label-width="140rpx"
          placeholder="请输入主题"
          clearable
        />
        <view class="px-24rpx py-16rpx">
          <view class="mb-8rpx text-26rpx text-[#666]">
            正文
          </view>
          <wd-textarea
            v-model="contentText"
            placeholder="请输入正文"
            :maxlength="500000"
            auto-height
            clearable
          />
        </view>
      </wd-cell-group>

      <!-- 回复或转发的原文引用 -->
      <view v-if="quoteContent" class="mt-24rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-12rpx text-26rpx text-[#999]">
          原文引用
        </view>
        <rich-text :nodes="sanitizeRichText(quoteContent)" />
      </view>

      <!-- 附件 -->
      <view v-if="draftNeedsRefresh" class="mt-24rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-16rpx text-26rpx text-[#666]">
          草稿已保存，附件信息尚未加载完成。请刷新后继续保存或发送。
        </view>
        <wd-button size="small" variant="plain" :loading="refreshingDraft" @click="refreshDraftAttachments">
          刷新附件
        </wd-button>
      </view>
      <view v-if="formData.attachments?.length || newFiles.length" class="mt-24rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-12rpx flex items-center justify-between">
          <text class="text-26rpx text-[#333] font-medium">附件</text>
          <!-- 仅 H5 支持选择本地文件，小程序端受 multipart 限制不新增附件 -->
          <!-- #ifdef H5 -->
          <wd-button size="small" variant="plain" :disabled="draftNeedsRefresh" @click="handleAddAttachment">
            添加附件
          </wd-button>
          <!-- #endif -->
        </view>
        <view
          v-for="attachment in formData.attachments"
          :key="attachment.part"
          class="mb-8rpx flex items-center gap-8rpx text-26rpx text-[#666]"
        >
          <wd-icon name="attach" size="26rpx" />
          <text class="line-clamp-1 min-w-0 flex-1">{{ attachment.name }}</text>
          <text v-if="!draftNeedsRefresh" class="shrink-0 text-[#f56c6c]" @click="handleRemoveAttachment(attachment.part)">移除</text>
        </view>
        <view
          v-for="(file, index) in newFiles"
          :key="file.name"
          class="mb-8rpx flex items-center gap-8rpx text-26rpx text-[#1677ff]"
        >
          <wd-icon name="attach" size="26rpx" />
          <text class="line-clamp-1 min-w-0 flex-1">{{ file.name }}</text>
          <text class="shrink-0 text-[#f56c6c]" @click="newFiles.splice(index, 1)">移除</text>
        </view>
      </view>
      <!-- #ifdef H5 -->
      <view v-else class="mt-24rpx">
        <wd-button size="small" variant="plain" :disabled="draftNeedsRefresh" @click="handleAddAttachment">
          添加附件
        </wd-button>
      </view>
      <!-- #endif -->
    </view>

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="formData.draftId"
          class="flex-1" type="danger" variant="plain"
          :disabled="formLoading || savingDraft"
          @click="handleDelete"
        >
          删除
        </wd-button>
        <wd-button
          class="flex-1" variant="plain"
          :loading="savingDraft"
          :disabled="formLoading || draftNeedsRefresh"
          @click="handleSaveDraft"
        >
          存草稿
        </wd-button>
        <wd-button
          class="flex-1" type="primary"
          :loading="formLoading"
          :disabled="savingDraft || draftNeedsRefresh"
          @click="handleSend"
        >
          发送
        </wd-button>
      </view>
    </view>
  </view>
</template>
