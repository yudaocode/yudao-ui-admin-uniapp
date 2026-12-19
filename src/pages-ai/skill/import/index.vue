<!-- 技能导入：上传 ZIP（先解析确认再导入）、从 Git 拉取（一次性，不做持续同步） -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiSkillImportGitReqVO, AiSkillImportZipPreviewRespVO } from '@/api/ai/skill'

import { ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { importSkillGitMy, importSkillZipMy, previewSkillZipImportMy } from '@/api/ai/skill'
import { delay, navigateBackPlus } from '@/utils'
import { formatFileSize } from '@/utils/download'
import { createFormSchema } from '@/utils/wot'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const ZIP_SIZE_MAX_MB = 4 // 压缩包的最大体积，参见后端 AiSkillUtils.ZIP_SIZE_MAX
const FILE_TYPES = 'md、txt、json、yaml、yml、csv' // 允许导入的文件类型，参见后端 AiSkillUtils.FILE_TYPES

const toast = useToast()
const dialog = useDialog()
const tabIndex = ref(0) // 导入方式：0 上传 ZIP；1 从 Git 拉取
const importing = ref(false)

const zipFile = ref<{ path: string, name: string, size: number }>() // 已选的压缩包
const parsing = ref(false) // 解析中
const preview = ref<AiSkillImportZipPreviewRespVO>() // 解析结果；解析失败时为空
const zipOverwrite = ref(true) // 已有同名技能时是否覆盖

const gitFormRef = ref<FormInstance>()
const gitForm = ref<AiSkillImportGitReqVO>({
  url: '',
  branch: '',
  directory: '',
  token: '',
  overwrite: true,
})
const gitSchema = createFormSchema({
  url: [
    { required: true, message: '仓库地址不能为空' },
    { pattern: /^https?:\/\/\S+$/i, message: '只支持 http / https 地址' },
  ],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/skill/index')
}

/** 选择压缩包：H5 使用 chooseFile，微信小程序使用 chooseMessageFile */
function handleChooseZip() {
  if (parsing.value || importing.value) {
    return
  }
  // #ifdef MP-WEIXIN
  uni.chooseMessageFile({
    count: 1,
    type: 'file',
    extension: ['zip'],
    success: (res) => {
      const file = res.tempFiles[0]
      handleZipChange(file.path, file.name, file.size)
    },
  })
  // #endif
  // #ifndef MP-WEIXIN
  uni.chooseFile({
    count: 1,
    extension: ['.zip'],
    success: (res) => {
      const file = (res.tempFiles as { path: string, name: string, size: number }[])[0]
      handleZipChange(file.path, file.name, file.size)
    },
  })
  // #endif
}

/** 选择了压缩包：先解析，确认后再导入 */
async function handleZipChange(path: string, name: string, size: number) {
  if (!name?.toLowerCase().endsWith('.zip')) {
    toast.warning('请选择 .zip 文件')
    return
  }
  if (size > ZIP_SIZE_MAX_MB * 1024 * 1024) {
    toast.warning(`压缩包不能超过 ${ZIP_SIZE_MAX_MB} MB`)
    return
  }
  zipFile.value = { path, name, size }
  preview.value = undefined
  zipOverwrite.value = true
  parsing.value = true
  try {
    preview.value = await previewSkillZipImportMy(path)
  } catch (error: any) {
    // 上传接口不经请求层提示，这里提示失败原因并保留「解析失败」的状态
    toast.error(error?.message || '解析失败')
  } finally {
    parsing.value = false
  }
}

/** 导入成功：通知列表刷新并返回 */
function handleSuccess() {
  uni.$emit('ai1:skill:reload')
  delay(handleBack)
}

/** 导入已解析的压缩包 */
async function submitZip() {
  if (!zipFile.value || !preview.value) {
    return
  }
  importing.value = true
  try {
    await importSkillZipMy(zipFile.value.path, preview.value.exists && zipOverwrite.value)
    toast.success('导入成功')
    handleSuccess()
  } catch (error: any) {
    // 上传接口不经请求层提示，这里提示失败原因
    toast.error(error?.message || '导入失败')
  } finally {
    importing.value = false
  }
}

/** 从 Git 拉取并导入 */
async function submitGit() {
  const { valid } = await gitFormRef.value!.validate()
  if (!valid) {
    return
  }
  importing.value = true
  try {
    const form = gitForm.value
    const result = await importSkillGitMy({
      url: form.url,
      branch: form.branch || undefined,
      directory: form.directory || undefined,
      token: form.token || undefined,
      overwrite: form.overwrite,
    })
    uni.$emit('ai1:skill:reload')
    // 有没导入的文件时，列出来让用户知道
    if (result.skippedCount > 0) {
      const paths = result.skippedPaths || []
      const more = result.skippedCount > paths.length ? ` 等 ${result.skippedCount} 个` : ''
      await dialog.alert({
        title: '导入成功',
        msg: `技能 ${result.name} 导入成功：${result.fileCount} 个文件。有 ${result.skippedCount} 个文件没有导入（类型不支持、符号链接或子模块）：${paths.join('、')}${more}`,
      }).catch(() => {}) // 关闭提示同样返回列表
      handleBack()
    } else {
      toast.success(`技能 ${result.name} 导入成功：${result.fileCount} 个文件`)
      delay(handleBack)
    }
  } finally {
    importing.value = false
  }
}

/** 导入 */
function handleSubmit() {
  if (tabIndex.value === 0) {
    submitZip()
  } else {
    submitGit()
  }
}
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="导入 Skill"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 导入方式 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" shrink>
        <wd-tab title="上传 ZIP" />
        <wd-tab title="从 Git 拉取" />
      </wd-tabs>
    </view>

    <!-- 上传 ZIP -->
    <view v-show="tabIndex === 0" class="pb-180rpx">
      <view
        class="mx-24rpx mt-24rpx flex flex-col items-center border-2rpx border-[#d9d9d9] rounded-12rpx border-dashed bg-white py-48rpx"
        @click="handleChooseZip"
      >
        <wd-icon name="upload" size="64rpx" color="#bbb" />
        <view class="mt-16rpx text-28rpx text-[#333]">
          点击选择 ZIP 文件
        </view>
        <view class="mt-8rpx px-32rpx text-center text-22rpx text-[#999] leading-34rpx">
          仅支持 .zip，不超过 {{ ZIP_SIZE_MAX_MB }} MB；包内根目录或一级子目录需含 SKILL.md
        </view>
      </view>

      <!-- 已选的文件与解析状态 -->
      <view v-if="zipFile" class="mx-24rpx mt-20rpx flex items-center gap-12rpx rounded-12rpx bg-white px-24rpx py-20rpx">
        <wd-icon name="file" size="36rpx" color="#666" />
        <text class="min-w-0 flex-1 truncate text-26rpx text-[#333]">{{ zipFile.name }}</text>
        <text class="shrink-0 text-22rpx text-[#999]">{{ formatFileSize(zipFile.size) }}</text>
        <wd-tag v-if="parsing" variant="light">
          解析中
        </wd-tag>
        <wd-tag v-else-if="preview" type="success" variant="light">
          解析成功
        </wd-tag>
        <wd-tag v-else type="danger" variant="light">
          解析失败
        </wd-tag>
      </view>

      <!-- 解析结果 -->
      <template v-if="preview">
        <view class="mt-24rpx">
          <wd-cell-group border>
            <wd-cell title="名称" :value="preview.name" />
            <wd-cell title="版本" :value="preview.version" />
            <wd-cell title="内容" :value="`${preview.fileCount} 个文件 · ${preview.directoryCount} 个目录`" />
            <wd-cell title="简介" :value="preview.description" />
          </wd-cell-group>
        </view>
        <view class="mx-24rpx mt-24rpx rounded-12rpx bg-white p-24rpx">
          <view class="mb-12rpx flex items-center">
            <text class="text-28rpx text-[#333] font-semibold">SKILL.md 预览</text>
            <text class="ml-auto text-22rpx text-[#999]">导入后按目录层级写入技能文件树</text>
          </view>
          <scroll-view scroll-y class="max-h-480rpx rounded-8rpx bg-[#f7f8fa]">
            <view class="whitespace-pre-wrap break-all p-20rpx text-24rpx text-[#666] leading-36rpx font-mono">
              {{ preview.content }}
            </view>
          </scroll-view>
          <view v-if="preview.exists" class="mt-16rpx">
            <wd-checkbox v-model="zipOverwrite">
              覆盖我已有的同名技能（不勾选则新建一个）
            </wd-checkbox>
          </view>
        </view>
      </template>
    </view>

    <!-- 从 Git 拉取 -->
    <view v-show="tabIndex === 1" class="pb-180rpx">
      <view class="mt-24rpx">
        <wd-form ref="gitFormRef" :model="gitForm" :schema="gitSchema">
          <wd-cell-group border>
            <wd-form-item title="仓库地址" title-width="180rpx" prop="url">
              <wd-input v-model="gitForm.url" :maxlength="500" clearable placeholder="https://github.com/yudaocode/ai-skills.git" />
            </wd-form-item>
            <wd-form-item title="分支" title-width="180rpx" prop="branch">
              <wd-input v-model="gitForm.branch" :maxlength="200" clearable placeholder="留空取仓库的默认分支" />
            </wd-form-item>
            <wd-form-item title="子目录" title-width="180rpx" prop="directory">
              <wd-input v-model="gitForm.directory" :maxlength="500" clearable placeholder="skills/sql-daily-report" />
              <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
                留空表示仓库根目录；该目录下需包含 SKILL.md
              </view>
            </wd-form-item>
            <wd-form-item title="访问令牌" title-width="180rpx" prop="token">
              <wd-input v-model="gitForm.token" :maxlength="500" show-password clearable placeholder="公开仓库不用填写" />
              <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
                私有仓库填写 Personal Access Token，仅本次拉取使用，不落库
              </view>
            </wd-form-item>
            <wd-form-item title="覆盖同名" title-width="180rpx" prop="overwrite">
              <wd-checkbox v-model="gitForm.overwrite">
                覆盖我已有的同名技能（不勾选则新建一个）
              </wd-checkbox>
            </wd-form-item>
          </wd-cell-group>
        </wd-form>
      </view>
      <view class="mx-24rpx mt-24rpx rounded-8rpx bg-[#e6f4ff] px-20rpx py-16rpx text-24rpx text-[#1677ff] leading-38rpx">
        <view>一次性拉取：浅克隆指定分支，读取子目录后写入文件树。</view>
        <view>不做持续同步；仓库更新后可再次导入覆盖。</view>
        <view>只导入 {{ FILE_TYPES }} 文本文件，脚本、图片等其它文件会跳过。</view>
      </view>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <wd-button
        type="primary"
        block
        :loading="importing"
        :disabled="tabIndex === 0 && !preview"
        @click="handleSubmit"
      >
        导入
      </wd-button>
    </view>
  </view>
</template>
