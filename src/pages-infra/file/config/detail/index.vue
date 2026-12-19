<!-- 文件配置详情页 -->
<script lang="ts" setup>
import type { FileConfigRespVO } from '@/api/infra/file-config'

import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteFileConfig, getFileConfig } from '@/api/infra/file-config'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, InfraFileStorageEnum } from '@/utils/constants'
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
const toast = useToast()
const dialog = useDialog()
const detailData = ref<FileConfigRespVO>()
const deleting = ref(false)
const isLocalLike = computed(() => [InfraFileStorageEnum.LOCAL, InfraFileStorageEnum.FTP, InfraFileStorageEnum.SFTP].includes(detailData.value?.storage as number)) // 本地/FTP/SFTP
const isFtpLike = computed(() => [InfraFileStorageEnum.FTP, InfraFileStorageEnum.SFTP].includes(detailData.value?.storage as number)) // FTP/SFTP
const isFtp = computed(() => detailData.value?.storage === InfraFileStorageEnum.FTP)
const isS3 = computed(() => detailData.value?.storage === InfraFileStorageEnum.S3) // S3

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/file/index')
}

/** 加载文件配置详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getFileConfig(id)
  } catch (error) {
    handleBack()
    throw error
  } finally {
    toast.close()
  }
}

/** 编辑文件配置 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-infra/file/config/form/index?id=${id}`,
  })
}

/** 删除文件配置 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该文件配置吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteFileConfig(id)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('infra:file-config:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="文件配置详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="配置编号" :value="detailData?.id" />
        <wd-cell title="配置名" :value="detailData?.name" />
        <wd-cell title="存储器">
          <dict-tag :type="DICT_TYPE.INFRA_FILE_STORAGE" :value="detailData?.storage" />
        </wd-cell>
        <wd-cell title="主配置">
          <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="detailData?.master" />
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>

      <!-- 存储配置详情 -->
      <wd-cell-group v-if="detailData?.config" border title="存储配置">
        <!-- Local / FTP / SFTP 配置 -->
        <template v-if="isLocalLike">
          <wd-cell title="基础路径" :value="detailData.config.basePath" />
          <template v-if="isFtpLike">
            <wd-cell title="主机地址" :value="detailData.config.host" />
            <wd-cell title="主机端口" :value="detailData.config.port" />
            <wd-cell title="用户名" :value="detailData.config.username" />
            <wd-cell title="密码" :value="detailData.config.password" />
          </template>
          <wd-cell v-if="isFtp" title="连接模式" :value="detailData.config.mode === 'Active' ? '主动模式' : '被动模式'" />
        </template>
        <!-- S3 配置 -->
        <template v-if="isS3">
          <wd-cell title="节点地址" :value="detailData.config.endpoint" />
          <wd-cell title="存储 bucket" :value="detailData.config.bucket" />
          <wd-cell title="accessKey" :value="detailData.config.accessKey" />
          <wd-cell title="accessSecret" :value="detailData.config.accessSecret" />
          <wd-cell title="Path Style" :value="detailData.config.enablePathStyleAccess ? '启用' : '禁用'" />
          <wd-cell title="公开访问" :value="detailData.config.enablePublicAccess ? '公开' : '私有'" />
          <wd-cell title="区域" :value="detailData.config.region" />
        </template>
        <!-- 通用配置 -->
        <wd-cell title="自定义域名" :value="detailData.config.domain" />
      </wd-cell-group>
    </view>

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['infra:file-config:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['infra:file-config:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
