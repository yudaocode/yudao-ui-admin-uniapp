<template>
  <wd-popup v-model="visible" position="bottom" custom-style="border-radius: 24rpx 24rpx 0 0;" @close="handleClose">
    <view class="p-32rpx">
      <view class="mb-24rpx flex items-center justify-between">
        <text class="truncate text-32rpx text-[#333] font-semibold">【{{ report?.name }}】{{ typeName }}分享</text>
        <wd-icon name="close" size="20px" @click="handleClose" />
      </view>

      <!-- 未配置管理后台地址：链接无法补全，不创建 -->
      <view v-if="!adminWebReady" class="rounded-12rpx bg-[#fff7e6] p-24rpx text-26rpx text-[#d46b08] leading-40rpx">
        分享链接由管理后台的分享页打开，当前未配置管理后台地址（VITE_ADMIN_WEB_BASEURL），无法生成可访问的链接。请联系管理员配置，或在电脑端管理后台创建分享。
      </view>

      <!-- 创建表单 -->
      <wd-form v-else-if="!result" ref="formRef" :model="formData" :schema="formSchema">
        <yd-form-picker
          v-model="formData.validDays"
          label="有效期"
          label-width="160rpx"
          prop="validDays"
          :dict-type="DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS"
          placeholder="请选择有效期"
        />
        <wd-form-item title="分享码" title-width="160rpx" center prop="passwordEnabled">
          <wd-switch v-model="formData.passwordEnabled" />
        </wd-form-item>
        <wd-form-item v-if="formData.passwordEnabled" title="自定义" title-width="160rpx" prop="password">
          <wd-input
            v-model="formData.password"
            :maxlength="10"
            clearable
            placeholder="4~10 位字母或数字，不填随机生成"
          />
        </wd-form-item>
      </wd-form>

      <!-- 创建结果：分享码只在这里出现一次 -->
      <view v-else>
        <wd-cell-group border>
          <wd-cell title="链接" title-width="120rpx">
            <text class="break-all text-26rpx">{{ result.url }}</text>
          </wd-cell>
          <wd-cell v-if="result.password" title="分享码" title-width="120rpx" :value="result.password" />
          <wd-cell title="有效期至" title-width="120rpx" :value="formData.validDays === 0 || !result.expireTime ? '永久有效' : formatDateTime(result.expireTime)" />
        </wd-cell-group>
        <view class="mt-16rpx text-24rpx text-[#999]">
          {{ result.password ? '分享码只显示这一次，关闭后无法再查看；访问者打开链接并输入分享码后查看报表正文。' : '访问者打开链接后查看报表正文。' }}
        </view>
      </view>

      <view v-if="adminWebReady" class="mt-32rpx flex gap-24rpx">
        <wd-button v-if="!result" class="flex-1" type="primary" :loading="loading" @click="handleCreate">
          创建链接
        </wd-button>
        <template v-else>
          <wd-button class="flex-1" variant="plain" @click="handleOpen">
            打开链接
          </wd-button>
          <wd-button class="flex-1" type="primary" @click="handleCopy">
            {{ result.password ? '复制链接和分享码' : '复制链接' }}
          </wd-button>
        </template>
      </view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AjReportRespVO } from '@/api/report/ajreport/report'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref, watch } from 'vue'
import { createShare } from '@/api/report/ajreport/share'
import { getIntDictOptions } from '@/hooks/useDict'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { createFormSchema } from '@/utils/wot'
import { AJ_REPORT_TYPE } from '../../utils/constants'
import { buildShareLinkUrl, getAdminWebBaseUrl, useAdminWeb } from '../../utils/web'

const props = defineProps<{
  modelValue: boolean
  report?: AjReportRespVO // 分享的报表、打印模板：用编码、名称、类型
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const toast = useToast()
const { openAdminWeb } = useAdminWeb()
const visible = computed({
  get: () => props.modelValue,
  set: val => emit('update:modelValue', val),
}) // 弹窗显示状态
const typeName = computed(() => props.report?.type === AJ_REPORT_TYPE.PRINT ? '打印模板' : '报表')
const adminWebReady = !!getAdminWebBaseUrl() // 是否配置了管理后台地址
const loading = ref(false) // 提交状态
const formData = ref({ validDays: undefined as number | undefined, passwordEnabled: false, password: '' })
const formSchema = createFormSchema({
  validDays: [{ required: true, message: '有效期不能为空' }],
  password: [{ pattern: /^[0-9a-z]{4,10}$/i, message: '4~10 位字母或数字' }], // 同后端 AjShareCreateReqVO.password
})
const formRef = ref<FormInstance>() // 表单组件引用
const result = ref<{ url: string, password: string, expireTime?: Date }>() // 创建结果

/** 打开时重置：有效期默认字典第一项 */
watch(
  () => props.modelValue,
  (val) => {
    if (val) {
      result.value = undefined
      formData.value = {
        validDays: getIntDictOptions(DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS)[0]?.value,
        passwordEnabled: false,
        password: '',
      }
    }
  },
)

/** 关闭弹窗 */
function handleClose() {
  visible.value = false
}

/** 创建分享：后端按报表类型校验分享权限和报表可见范围 */
async function handleCreate() {
  const { valid } = await formRef.value.validate()
  if (!valid || !props.report?.code) {
    return
  }
  loading.value = true
  try {
    const { validDays, passwordEnabled, password } = formData.value
    const share = await createShare({
      reportCode: props.report.code,
      validDays: validDays!,
      passwordEnabled,
      password: passwordEnabled && password ? password : undefined, // 没开启分享码时不提交自定义分享码
    })
    result.value = { url: buildShareLinkUrl(share.code), password: share.password || '', expireTime: share.expireTime }
    toast.success('创建成功')
  } finally {
    loading.value = false
  }
}

/** 复制链接（和分享码） */
function handleCopy() {
  const { url, password } = result.value!
  uni.setClipboardData({
    data: password ? `AJ-Report分享链接：${url}  分享码：${password}` : `AJ-Report分享链接：${url}`,
    success: () => toast.success('复制成功'),
  })
}

/** 打开分享页：与查看页相同的可信管理后台宿主 */
function handleOpen() {
  openAdminWeb(result.value!.url, '分享页', '分享页在浏览器中渲染报表正文', true)
}
</script>
