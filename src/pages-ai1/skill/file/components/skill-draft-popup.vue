<template>
  <!-- AI 生成、优化 / 改写 SKILL.md 草稿 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    custom-style="max-height: 90vh; border-radius: 32rpx 32rpx 0 0;"
  >
    <view class="h-[86vh] flex flex-col overflow-hidden px-24rpx pb-24rpx pt-24rpx">
      <view class="mb-20rpx flex shrink-0 items-center justify-between gap-16rpx">
        <text class="min-w-0 flex-1 truncate text-32rpx text-[#222] font-semibold">
          {{ title }}
        </text>
        <wd-icon name="close" size="36rpx" color="#999" @click="visible = false" />
      </view>

      <scroll-view scroll-y class="min-h-0 flex-1">
        <!-- 方式 -->
        <wd-radio-group v-model="mode" type="button" :disabled="generating">
          <wd-radio value="generate">
            生成
          </wd-radio>
          <wd-radio value="optimize" :disabled="!currentContent.trim()">
            优化 / 改写
          </wd-radio>
        </wd-radio-group>
        <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
          {{ mode === 'optimize' ? '基于编辑器中的当前内容（含未保存的修改）优化或改写' : '按需求说明重新生成整篇 SKILL.md，不参考当前内容' }}
        </view>

        <!-- 需求说明 / 优化方向 -->
        <view class="mb-12rpx mt-24rpx text-28rpx text-[#333] font-semibold">
          {{ mode === 'optimize' ? '优化方向' : '需求说明' }}
        </view>
        <view class="rounded-12rpx bg-[#f8f8f8] p-8rpx">
          <wd-textarea
            v-model="requirements[mode]"
            :maxlength="2000"
            show-word-limit
            :placeholder="mode === 'optimize' ? '例如：补充输出格式，精简步骤；改写为更易执行的清单' : '例如：分析订单统计口径，输出日报表格式'"
          />
        </view>
        <view class="mt-16rpx flex items-center gap-16rpx">
          <wd-button size="small" type="primary" :loading="generating" @click="handleGenerate">
            {{ drafts[mode] ? '重新生成' : '生成草稿' }}
          </wd-button>
          <text class="min-w-0 flex-1 text-22rpx text-[#999]">草稿只在这里预览，确认回填后仍需手动保存</text>
        </view>

        <!-- 草稿 -->
        <view class="mb-12rpx mt-24rpx text-28rpx text-[#333] font-semibold">
          草稿
        </view>
        <view class="rounded-12rpx bg-[#f8f8f8] p-8rpx">
          <wd-textarea
            v-model="drafts[mode]"
            auto-height
            :maxlength="-1"
            placeholder="生成后在此预览，可直接修改"
            custom-style="--wot-textarea-inner-min-height: 480rpx; --wot-textarea-inner-font-size: 24rpx; --wot-textarea-inner-line-height: 38rpx;"
          />
        </view>
      </scroll-view>

      <!-- 底部操作 -->
      <view class="mt-20rpx flex shrink-0 gap-16rpx">
        <wd-button class="flex-1" variant="plain" @click="visible = false">
          取消
        </wd-button>
        <wd-button class="flex-1" type="primary" :disabled="!drafts[mode].trim() || generating" @click="handleApply">
          确认回填
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import { computed, reactive, ref } from 'vue'
import { generateSkillDraft, optimizeSkillDraft } from '@/api/ai1/skill'

const props = defineProps<{
  skillId: number // 技能编号
}>()

const emit = defineEmits<{
  apply: [content: string] // 确认回填
}>()

type DraftMode = 'generate' | 'optimize' // generate - 生成；optimize - 优化 / 改写当前内容

const visible = ref(false) // 弹窗显示状态
const mode = ref<DraftMode>('generate') // 方式
const requirements = reactive<Record<DraftMode, string>>({ generate: '', optimize: '' }) // 各方式的需求说明或优化方向
const drafts = reactive<Record<DraftMode, string>>({ generate: '', optimize: '' }) // 各方式的草稿
const generating = ref(false) // 生成中
const currentContent = ref('') // 编辑器中的当前内容（含未保存的修改）
const title = computed(() => mode.value === 'optimize' ? 'AI 优化 / 改写 SKILL.md' : 'AI 生成 SKILL.md') // 弹窗标题

/** 打开弹窗：按入口预选方式；当前内容为空时只能生成；需求与草稿按方式分别保留 */
function open(content: string, openMode: DraftMode) {
  currentContent.value = content
  mode.value = content.trim() ? openMode : 'generate'
  visible.value = true
}

/** 生成草稿：生成不传当前内容，优化 / 改写传当前内容；失败时不清空需求与已有草稿 */
async function handleGenerate() {
  const targetMode = mode.value
  const requirement = requirements[targetMode].trim() || undefined
  generating.value = true
  try {
    drafts[targetMode] = targetMode === 'optimize'
      ? await optimizeSkillDraft({ skillId: props.skillId, requirement, content: currentContent.value })
      : await generateSkillDraft({ skillId: props.skillId, requirement })
  } finally {
    generating.value = false
  }
}

/** 确认回填 */
function handleApply() {
  emit('apply', drafts[mode.value])
  visible.value = false
}

defineExpose({ open })
</script>
