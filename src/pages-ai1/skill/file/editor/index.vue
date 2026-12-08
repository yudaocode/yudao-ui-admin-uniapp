<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      :title="isReadonly ? '文件查看' : '文件编辑'"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 文件信息 -->
    <view class="shrink-0 bg-white px-24rpx py-20rpx">
      <view class="flex items-center gap-12rpx">
        <text class="min-w-0 flex-1 truncate text-30rpx text-[#333] font-semibold">
          {{ file?.name || '-' }}
        </text>
        <wd-tag v-if="file?.fileType" type="primary" variant="light">
          {{ file.fileType }}
        </wd-tag>
        <wd-tag v-if="file?.locked" type="warning" variant="light">
          固定
        </wd-tag>
        <wd-tag v-if="isReadonly" type="warning" variant="light">
          只读
        </wd-tag>
        <wd-tag v-if="dirty" type="danger" variant="light">
          未保存
        </wd-tag>
      </view>
      <!-- AI 草稿：生成整篇，或优化 / 改写当前内容；只读时不展示 -->
      <view v-if="canUpdate && isSkillMd" class="mt-16rpx flex gap-16rpx">
        <wd-button class="flex-1" size="small" variant="plain" icon="robot" @click="handleOpenDraft('generate')">
          AI 生成
        </wd-button>
        <wd-button
          class="flex-1"
          size="small"
          variant="plain"
          icon="edit"
          :disabled="!content.trim()"
          @click="handleOpenDraft('optimize')"
        >
          AI 优化 / 改写
        </wd-button>
      </view>
    </view>

    <!-- 编辑 / 预览切换：仅 Markdown 文件支持预览 -->
    <view v-if="isMarkdown" class="shrink-0 bg-white">
      <wd-tabs v-model="tabIndex" shrink>
        <wd-tab title="编辑" />
        <wd-tab title="预览" />
      </wd-tabs>
    </view>

    <!-- 内容区域 -->
    <scroll-view scroll-y class="min-h-0 flex-1">
      <!-- 有保存按钮时，底部留出固定保存栏的高度，内容可以滚动到底 -->
      <view class="p-24rpx" :class="{ 'pb-160rpx': canUpdate }">
        <view v-show="tabIndex === 0" class="rounded-12rpx bg-white p-16rpx">
          <wd-textarea
            v-model="content"
            auto-height
            compact
            :disabled="!canUpdate"
            placeholder="请输入文件内容"
            custom-style="--wot-textarea-inner-min-height: 640rpx; --wot-textarea-inner-font-size: 26rpx; --wot-textarea-inner-line-height: 42rpx;"
          />
        </view>
        <view v-if="isMarkdown && tabIndex === 1" class="rounded-12rpx bg-white p-24rpx">
          <!-- SKILL.md 头信息：按纯文本逐行展示，避免 name、description 被 Markdown 解析成标题 -->
          <view
            v-if="preview.frontmatter !== null"
            class="mb-20rpx whitespace-pre-wrap break-all border-2rpx border-[#bae0ff] rounded-8rpx border-solid bg-[#e6f4ff] px-20rpx py-16rpx text-24rpx leading-38rpx font-mono"
          >
            {{ preview.frontmatter }}
          </view>
          <YdMarkdown v-if="preview.body" :content="preview.body" />
          <wd-empty v-else-if="preview.frontmatter === null" icon="content" tip="暂无内容" />
        </view>
      </view>
    </scroll-view>

    <!-- 底部保存按钮 -->
    <view v-if="canUpdate" class="yd-detail-footer">
      <wd-button
        type="primary"
        block
        :loading="saving"
        :disabled="!file"
        @click="handleSave"
      >
        保存内容
      </wd-button>
    </view>

    <!-- AI 草稿弹窗 -->
    <SkillDraftPopup v-if="file" ref="draftPopupRef" :skill-id="file.skillId" @apply="handleApplyDraft" />
  </view>
</template>

<script lang="ts" setup>
import type { AiSkillFileRespVO } from '@/api/ai1/skill'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'
import { getSkillFile, updateSkillFileContent } from '@/api/ai1/skill'
import { useAccess } from '@/hooks/useAccess'
import YdMarkdown from '@/pages-ai1/components/yd-markdown/yd-markdown.vue'
import { navigateBackPlus } from '@/utils'
import SkillDraftPopup from './modules/skill-draft-popup.vue'

const props = defineProps<{
  id?: number | any
  from?: string // 入口：manager 进入时 Markdown 默认预览
  readonly?: string // 是否只读
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const isReadonly = computed(() => props.readonly === 'true') // 是否只读
const canUpdate = computed(() => !isReadonly.value && hasAccessByCodes(['ai1:skill:update'])) // 是否可修改
const file = ref<AiSkillFileRespVO>() // 文件信息
const content = ref('') // 编辑器内容
const original = ref('') // 已加载或已保存的内容
const tabIndex = ref(0) // 当前标签：0 - 编辑；1 - 预览
const saving = ref(false) // 保存状态
const draftPopupRef = ref<InstanceType<typeof SkillDraftPopup>>() // AI 草稿弹窗引用

const isMarkdown = computed(() => file.value?.fileType === 'md') // 是否为 Markdown 文件
const isSkillMd = computed(() => file.value?.parentId === 0 && file.value?.name === 'SKILL.md') // 是否为根级 SKILL.md
const dirty = computed(() => !!file.value && content.value !== original.value) // 是否有未保存的修改
const preview = computed<{ frontmatter: string | null, body: string }>(() => { // 根级 SKILL.md 文首的 --- 头信息拆出单独展示
  const match = isSkillMd.value
    ? content.value.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/)
    : null
  if (!match) {
    return { frontmatter: null, body: content.value }
  }
  return {
    frontmatter: match[1].replace(/\r\n/g, '\n'),
    body: content.value.slice(match[0].length),
  }
})

/** 返回上一页：有未保存的修改时确认 */
async function handleBack() {
  if (dirty.value) {
    try {
      await dialog.confirm({
        title: '提示',
        msg: '文件有未保存的修改，离开后修改将丢失，是否离开？',
        confirmButtonText: '离开',
        cancelButtonText: '继续编辑',
      })
    } catch {
      return
    }
  }
  navigateBackPlus('/pages-ai1/skill/index')
}

/** 加载文件 */
async function getDetail() {
  if (!props.id) {
    return
  }
  try {
    toast.loading('加载中...')
    file.value = await getSkillFile(Number(props.id))
    original.value = file.value.content ?? ''
    content.value = original.value
    // 控制台进入时，Markdown 默认预览
    tabIndex.value = props.from === 'manager' && isMarkdown.value ? 1 : 0
  } finally {
    toast.close()
  }
}

/** 保存文件内容 */
async function handleSave() {
  if (!file.value || !canUpdate.value || saving.value) {
    return
  }
  const value = content.value
  saving.value = true
  try {
    await updateSkillFileContent({ id: file.value.id, content: value })
    original.value = value
    toast.success('保存成功')
    // 刷新文件列表中的大小，以及技能列表、详情
    uni.$emit('ai1:skill-file:reload')
    uni.$emit('ai1:skill:reload')
  } finally {
    saving.value = false
  }
}

/** 打开 AI 草稿弹窗：generate - 生成；optimize - 优化 / 改写当前内容（含未保存的修改） */
function handleOpenDraft(mode: 'generate' | 'optimize') {
  draftPopupRef.value?.open(content.value, mode)
}

/** 确认回填草稿：只回填编辑器并标记未保存，由用户再保存 */
function handleApplyDraft(draft: string) {
  content.value = draft
  tabIndex.value = 0
}

/** 初始化 */
onMounted(() => {
  getDetail()
})
</script>
