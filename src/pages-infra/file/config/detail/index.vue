<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="文件配置详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="配置编号" :value="formData?.id" />
        <wd-cell title="配置名" :value="formData?.name" />
        <wd-cell title="存储器">
          <dict-tag :type="DICT_TYPE.INFRA_FILE_STORAGE" :value="formData?.storage" />
        </wd-cell>
        <wd-cell title="主配置">
          <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="formData?.master" />
        </wd-cell>
        <wd-cell title="备注" :value="formData?.remark ?? '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(formData?.createTime)" />
      </wd-cell-group>

      <!-- 存储配置详情 -->
      <wd-cell-group v-if="formData?.config" border title="存储配置">
        <!-- Local / FTP / SFTP 配置 -->
        <template v-if="isLocalLike">
          <wd-cell title="基础路径" :value="formData.config.basePath ?? '-'" />
          <template v-if="isFtpLike">
            <wd-cell title="主机地址" :value="formData.config.host ?? '-'" />
            <wd-cell title="主机端口" :value="formData.config.port ?? '-'" />
            <wd-cell title="用户名" :value="formData.config.username ?? '-'" />
            <wd-cell title="密码" :value="formData.config.password ?? '-'" />
          </template>
          <wd-cell v-if="isFtp" title="连接模式" :value="formData.config.mode === 'Active' ? '主动模式' : '被动模式'" />
        </template>
        <!-- S3 配置 -->
        <template v-if="isS3">
          <wd-cell title="节点地址" :value="formData.config.endpoint" />
          <wd-cell title="存储 bucket" :value="formData.config.bucket" />
          <wd-cell title="accessKey" :value="formData.config.accessKey" />
          <wd-cell title="accessSecret" :value="formData.config.accessSecret" />
          <wd-cell title="Path Style" :value="formData.config.enablePathStyleAccess ? '启用' : '禁用'" />
          <wd-cell title="公开访问" :value="formData.config.enablePublicAccess ? '公开' : '私有'" />
          <wd-cell title="区域" :value="formData.config.region ?? '-'" />
        </template>
        <!-- 通用配置 -->
        <wd-cell title="自定义域名" :value="formData.config.domain ?? '-'" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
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

<script lang="ts" setup>
import type { FileConfigRespVO } from '@/api/infra/file-config'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onShow } from '@dcloudio/uni-app'
import { computed, ref } from 'vue'
import { deleteFileConfig, getFileConfig } from '@/api/infra/file-config'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, InfraFileStorageEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

const props = defineProps<{
  id?: number | any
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
const formData = ref<FileConfigRespVO>() // 详情数据
const deleting = ref(false) // 删除状态
const isLocalLike = computed(() => [InfraFileStorageEnum.LOCAL, InfraFileStorageEnum.FTP, InfraFileStorageEnum.SFTP].includes(formData.value?.storage as number)) // 本地/FTP/SFTP
const isFtpLike = computed(() => [InfraFileStorageEnum.FTP, InfraFileStorageEnum.SFTP].includes(formData.value?.storage as number)) // FTP/SFTP
const isFtp = computed(() => formData.value?.storage === InfraFileStorageEnum.FTP) // FTP
const isS3 = computed(() => formData.value?.storage === InfraFileStorageEnum.S3) // S3

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-infra/file/index')
}

/** 加载详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  try {
    toast.loading('加载中...')
    formData.value = await getFileConfig(props.id)
  } finally {
    toast.close()
  }
}

/** 编辑 */
function handleEdit() {
  uni.navigateTo({
    url: `/pages-infra/file/config/form/index?id=${props.id}`,
  })
}

/** 删除 */
async function handleDelete() {
  if (!props.id) {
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
  // 执行删除
  deleting.value = true
  try {
    await deleteFileConfig(props.id)
    toast.success('删除成功')
    uni.$emit('infra:file-config:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onShow(() => {
  getDetail()
})
</script>
