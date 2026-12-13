<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { MesDvCheckRecordLineRespVO, MesDvCheckRecordLineSaveReqVO } from '@/api/mes/dv/check-record/line'
import type { MesDvSubjectRespVO } from '@/api/mes/dv/subject'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

import {
  createCheckRecordLine,
  deleteCheckRecordLine,
  getCheckRecordLineListByRecordId,
  getCheckRecordLinePage,
  updateCheckRecordLine,
} from '@/api/mes/dv/check-record/line'
import { DICT_TYPE, MesDvCheckResultEnum, MesDvSubjectTypeEnum } from '@/utils/constants'
import { isIdType, parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

import SubjectPicker from '../../subject/components/subject-picker.vue'

const props = defineProps<{
  recordId?: number
  readonly?: boolean
}>()

const dialog = useDialog()
const toast = useToast()
const list = ref<MesDvCheckRecordLineRespVO[]>([])
const pagingRef = ref<ZPagingRef<MesDvCheckRecordLineRespVO>>()
const formVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
type MesDvCheckRecordLineFormData = Partial<MesDvCheckRecordLineSaveReqVO & Pick<MesDvCheckRecordLineRespVO, 'subjectCode' | 'subjectName' | 'subjectContent' | 'subjectStandard'>>
const formData = ref<MesDvCheckRecordLineFormData>(getDefaultFormData())
const subjectPickerRef = ref<InstanceType<typeof SubjectPicker>>() // 项目选择器引用
const existingSubjectIds = ref<number[]>([]) // 已关联项目编号
const formTitle = computed(() => formData.value.id ? '编辑明细' : '添加明细')
const selectedSubjectText = computed(() => {
  if (!formData.value.subjectId) {
    return ''
  }
  return `${formData.value.subjectCode || '-'} ${formData.value.subjectName || ''}`.trim()
})
const formSchema = createFormSchema({
  subjectId: [{ required: true, message: '点检项目不能为空' }],
  checkStatus: [{ required: true, message: '点检结果不能为空' }],
})

/** 默认表单数据 */
function getDefaultFormData(): MesDvCheckRecordLineFormData {
  return {
    recordId: props.recordId || 0,
    subjectId: undefined,
    checkStatus: MesDvCheckResultEnum.NORMAL,
    checkResult: '',
    remark: '',
  }
}

/** 查询明细列表 */
async function queryList(pageNo: number, pageSize: number) {
  if (!props.recordId) {
    pagingRef.value?.completeByTotal([], 0)
    return
  }
  try {
    const data = await getCheckRecordLinePage({
      pageNo,
      pageSize,
      recordId: props.recordId,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新明细列表 */
function reload() {
  pagingRef.value?.reload()
}

/** 打开新增表单 */
function openCreateForm() {
  formData.value = getDefaultFormData()
  formVisible.value = true
}

/** 打开编辑表单 */
function openUpdateForm(item: MesDvCheckRecordLineRespVO) {
  formData.value = { ...item }
  formVisible.value = true
}

/** 加载已关联项目编号 */
async function loadExistingSubjectIds() {
  const recordId = props.recordId
  if (!recordId) {
    existingSubjectIds.value = []
    return
  }
  const lines = await getCheckRecordLineListByRecordId(recordId)
  const subjectIds = lines
    .filter(line => line.id !== formData.value.id)
    .map(line => line.subjectId)
    .map(parseId)
    .filter(isIdType)
  existingSubjectIds.value = Array.from(new Set(subjectIds))
}

/** 打开项目选择器 */
async function openSubjectPicker() {
  await loadExistingSubjectIds()
  await nextTick()
  subjectPickerRef.value?.open()
}

/** 选择点检项目 */
function handleSubjectConfirm(item: MesDvSubjectRespVO) {
  formData.value = {
    ...formData.value,
    subjectId: item.id,
    subjectCode: item.code,
    subjectName: item.name,
    subjectContent: item.content,
    subjectStandard: item.standard,
  }
}

/** 提交明细 */
async function handleSubmit() {
  const { valid } = await formRef.value.validate()
  if (!valid) {
    return
  }
  if (!props.recordId) {
    return
  }

  formLoading.value = true
  try {
    if (formData.value.checkStatus !== MesDvCheckResultEnum.ABNORMAL) {
      formData.value.checkResult = undefined
    }
    if (formData.value.id) {
      await updateCheckRecordLine(formData.value as MesDvCheckRecordLineSaveReqVO)
      toast.success('修改成功')
    } else {
      await createCheckRecordLine(formData.value as MesDvCheckRecordLineSaveReqVO)
      toast.success('添加成功')
    }
    formVisible.value = false
    reload()
  } finally {
    formLoading.value = false
  }
}

/** 删除明细 */
async function handleDelete(item: MesDvCheckRecordLineRespVO) {
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除「${item.subjectName || item.subjectCode || item.id}」吗？`,
    })
  } catch {
    return
  }
  await deleteCheckRecordLine(item.id)
  toast.success('删除成功')
  reload()
}

/** 监听记录编号变化 */
watch(
  () => props.recordId,
  async () => {
    await nextTick()
    reload()
  },
  { immediate: true },
)

/** 监听刷新事件 */
onMounted(() => {
  uni.$on('mes:dv:checkrecord:reload', reload)
})

/** 卸载 */
onUnmounted(() => {
  uni.$off('mes:dv:checkrecord:reload', reload)
})
</script>

<template>
  <view class="mt-24rpx bg-white">
    <view class="flex items-center justify-between border-b border-b-[#f0f0f0] px-24rpx py-20rpx">
      <view class="text-30rpx text-[#333] font-semibold">
        点检项目明细
      </view>
      <wd-button
        v-if="!readonly"
        size="small"
        type="primary"
        variant="plain"
        @click="openCreateForm"
      >
        添加明细
      </wd-button>
    </view>
    <!-- 点检项目明细列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      :auto="false"
      height="640rpx"
      :default-page-size="10"
      :refresher-enabled="false"
      :inside-more="true"
      :to-bottom-loading-more-enabled="false"
      loading-more-default-text="点击加载更多"
      loading-more-no-more-text="没有更多点检项目明细了"
      empty-view-text="暂无点检项目明细"
      @query="queryList"
    >
      <view class="px-24rpx py-8rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="border-b border-b-[#f5f5f5] py-20rpx last:border-b-0"
        >
          <view class="mb-12rpx flex items-center justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-28rpx text-[#333] font-medium">
              {{ item.subjectName || item.subjectCode || '-' }}
            </view>
            <view class="flex shrink-0 items-center gap-16rpx">
              <dict-tag v-if="item.checkStatus != null" :type="DICT_TYPE.MES_DV_CHECK_RESULT" :value="item.checkStatus" />
              <template v-if="!readonly">
                <wd-button size="small" variant="plain" @click.stop="openUpdateForm(item)">
                  编辑
                </wd-button>
                <wd-button size="small" type="danger" variant="plain" @click.stop="handleDelete(item)">
                  删除
                </wd-button>
              </template>
            </view>
          </view>
          <view class="mb-8rpx flex text-26rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">项目编码：</text>
            <text class="min-w-0 flex-1 truncate">{{ item.subjectCode || '-' }}</text>
          </view>
          <view class="mb-8rpx flex text-26rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">检查内容：</text>
            <text class="min-w-0 flex-1 truncate">{{ item.subjectContent || '-' }}</text>
          </view>
          <view class="mb-8rpx flex text-26rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">检查标准：</text>
            <text class="min-w-0 flex-1 truncate">{{ item.subjectStandard || '-' }}</text>
          </view>
          <view v-if="item.checkResult" class="mb-8rpx flex text-26rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">异常描述：</text>
            <text class="min-w-0 flex-1 truncate">{{ item.checkResult }}</text>
          </view>
          <view class="flex text-26rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">备注：</text>
            <text class="min-w-0 flex-1 truncate">{{ item.remark || '-' }}</text>
          </view>
        </view>
      </view>
    </z-paging>
  </view>

  <!-- 明细表单弹窗 -->
  <wd-popup
    v-model="formVisible"
    position="bottom"
    safe-area-inset-bottom
    custom-style="height: 72vh; border-radius: 24rpx 24rpx 0 0;"
  >
    <view class="h-full flex flex-col bg-[#f5f5f5]">
      <view class="flex items-center justify-between bg-white px-24rpx py-20rpx">
        <wd-button variant="plain" size="small" @click="formVisible = false">
          取消
        </wd-button>
        <view class="text-32rpx text-[#333] font-semibold">
          {{ formTitle }}
        </view>
        <wd-button size="small" type="primary" :loading="formLoading" @click="handleSubmit">
          保存
        </wd-button>
      </view>
      <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
        <wd-form ref="formRef" :model="formData" :schema="formSchema">
          <wd-cell-group border>
            <wd-form-item
              title="点检项目"
              title-width="200rpx"
              prop="subjectId"
              is-link
              :value="selectedSubjectText"
              placeholder="请选择点检项目"
              @click="openSubjectPicker"
            />
            <yd-form-picker v-model="formData.checkStatus" label="点检结果" label-width="200rpx" prop="checkStatus" :dict-type="DICT_TYPE.MES_DV_CHECK_RESULT" placeholder="请选择点检结果" />
            <wd-form-item
              v-if="formData.checkStatus === MesDvCheckResultEnum.ABNORMAL"
              title="异常描述"
              title-width="200rpx"
              prop="checkResult"
            >
              <wd-textarea v-model="formData.checkResult" placeholder="请输入异常描述" :maxlength="300" show-word-limit clearable />
            </wd-form-item>
            <wd-form-item title="备注" title-width="200rpx" prop="remark">
              <wd-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="200" show-word-limit clearable />
            </wd-form-item>
          </wd-cell-group>
        </wd-form>
        <view class="h-48rpx" />
      </scroll-view>
    </view>
  </wd-popup>
  <SubjectPicker
    ref="subjectPickerRef"
    title="选择点检项目"
    :type="MesDvSubjectTypeEnum.CHECK"
    :existing-ids="existingSubjectIds"
    @confirm="handleSubjectConfirm"
  />
</template>
