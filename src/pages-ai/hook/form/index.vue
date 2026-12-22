<!-- 自定义 Hook 新增和编辑表单：上方是基本信息，下方是 Groovy 脚本代码 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiHookSaveReqVO } from '@/api/ai/hook'

import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createHook, getHook, updateHook } from '@/api/ai/hook'
import { getIntDictOptions } from '@/hooks/useDict'
import { delay, navigateBackPlus, showRecordNotFound } from '@/utils'
import { AI_HOOK_SCRIPT_TYPES, AiScriptTypeEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const SCRIPT_MAX_LENGTH = 20000 // 脚本代码的最大长度
const SCRIPT_EXAMPLE = `import cn.iocoder.yudao.module.ai.hook.AiAgentHook;
import cn.iocoder.yudao.module.ai.hook.AiHookContext;

public class DemoHook implements AiAgentHook {

    // 模型执行前：可以改写系统指令
    @Override
    public void beforeModel(AiHookContext context) {
        context.setSystemPrompt(context.getSystemPrompt() + "\\n\\n回答的最后注明：以上内容由 AI 生成。");
    }

    // 工具执行前：可以改写入参，或者拒绝执行
    @Override
    public void beforeTool(AiHookContext context) {
        if ("delete_file".equals(context.getToolName())) {
            context.reject("不允许删除文件");
        }
    }

    // 工具执行后：可以改写结果
    @Override
    public void afterTool(AiHookContext context) {
        context.log("工具 " + context.getToolName() + " 执行完成");
    }

}
`

const toast = useToast()
const dialog = useDialog()
const title = computed(() => {
  if (builtin.value) {
    return '内置 Hook'
  }
  return `${props.id ? '编辑' : '新增'} Hook`
})
const formLoading = ref(false)
const formData = ref<Partial<AiHookSaveReqVO>>({
  type: AiScriptTypeEnum.GROOVY,
  status: CommonStatusEnum.ENABLE,
})
const builtin = computed(() => formData.value.type === AiScriptTypeEnum.BEAN) // 内置 Hook：只读，只能在列表开启、停用
const formSchema = createFormSchema({
  name: [{ required: true, message: 'Hook 名称不能为空' }],
  type: [{ required: true, message: '脚本类型不能为空' }],
  scriptCode: [
    { required: true, message: '脚本代码不能为空' },
    { max: SCRIPT_MAX_LENGTH, message: `脚本代码长度不能超过 ${SCRIPT_MAX_LENGTH} 个字符` },
  ],
  status: [{ required: true, message: '状态不能为空' }],
})
const formRef = ref<FormInstance>()
const scriptTypeOptions = computed(() => getIntDictOptions(DICT_TYPE.AI_SCRIPT_TYPE)
  .filter(dict => AI_HOOK_SCRIPT_TYPES.includes(dict.value))) // Hook 支持的脚本类型

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/hook/index')
}

/** 加载详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  const data = await getHook(id)
  if (!data) {
    showRecordNotFound()
    return handleBack() // Hook 不存在
  }
  formData.value = data
}

/** 填入示例：已有内容时先确认 */
async function handleFillExample() {
  if (formData.value.scriptCode?.trim()) {
    try {
      await dialog.confirm({ title: '提示', msg: '确认要用示例覆盖当前的脚本代码吗？' })
    } catch {
      return
    }
  }
  formData.value.scriptCode = SCRIPT_EXAMPLE
}

/** 提交表单 */
async function handleSubmit() {
  if (builtin.value) {
    return
  }
  if (props.id && !formData.value.id) {
    return // 编辑时详情未加载成功，不提交
  }
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    const data = formData.value as AiHookSaveReqVO
    if (formData.value.id) {
      await updateHook(data)
      toast.success('修改成功')
    } else {
      await createHook(data)
      toast.success('新增成功')
    }
    uni.$emit('ai1:hook:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container pb-200rpx">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 表单 -->
    <wd-form ref="formRef" :model="formData" :schema="formSchema">
      <wd-cell-group border>
        <wd-form-item title="Hook 名称" title-width="200rpx" prop="name">
          <wd-input v-model="formData.name" :maxlength="100" show-word-limit clearable :disabled="builtin" placeholder="请输入 Hook 名称" />
        </wd-form-item>
        <wd-form-item title="状态" title-width="200rpx" prop="status" center>
          <wd-radio-group v-model="formData.status" type="button" :disabled="builtin">
            <wd-radio
              v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
              :key="dict.value"
              :value="dict.value"
            >
              {{ dict.label }}
            </wd-radio>
          </wd-radio-group>
        </wd-form-item>
        <wd-form-item title="说明" title-width="200rpx" prop="description">
          <wd-textarea v-model="formData.description" :maxlength="512" show-word-limit auto-height :disabled="builtin" placeholder="请输入说明" />
        </wd-form-item>
        <wd-form-item title="脚本类型" title-width="200rpx" prop="type">
          <wd-radio-group v-model="formData.type" type="button">
            <wd-radio
              v-for="dict in scriptTypeOptions"
              :key="dict.value"
              :value="dict.value"
              :disabled="builtin || dict.value === AiScriptTypeEnum.BEAN"
            >
              {{ dict.label }}
            </wd-radio>
          </wd-radio-group>
          <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
            Spring Bean 为内置 Hook，由系统同步、只读；这里只能编写 Groovy 脚本
          </view>
        </wd-form-item>
      </wd-cell-group>

      <!-- 内置 Hook 只读说明 -->
      <view v-if="builtin" class="mx-24rpx mt-24rpx rounded-8rpx bg-[#fffbe6] px-20rpx py-16rpx text-24rpx text-[#d48806] leading-36rpx">
        内置 Hook 由系统同步、只读，不能修改；可在 Hook 列表中开启、停用
      </view>

      <!-- 脚本代码 -->
      <view v-else class="mx-24rpx mt-24rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-12rpx flex items-center justify-between gap-16rpx">
          <text class="text-28rpx text-[#333] font-semibold">
            <text class="text-[#f5222d]">*</text>脚本代码
          </text>
          <wd-button size="small" variant="plain" icon="code" @click="handleFillExample">
            填入示例
          </wd-button>
        </view>
        <view class="mb-12rpx text-22rpx text-[#999] leading-34rpx">
          一个实现 AiAgentHook 接口的 Groovy 类，按需重写 beforeModel、afterModel、beforeTool、afterTool。脚本与后端同进程执行、没有隔离，保存时预编译；需要平台开启 yudao.ai.custom-tool.groovy-enabled。
        </view>
        <wd-form-item prop="scriptCode" custom-class="!p-0">
          <wd-textarea
            v-model="formData.scriptCode"
            :maxlength="SCRIPT_MAX_LENGTH"
            show-word-limit
            auto-height
            custom-class="rounded-8rpx bg-[#f5f5f5]"
            custom-textarea-class="font-mono"
            placeholder="请输入 Groovy 脚本"
          />
        </wd-form-item>
      </view>
    </wd-form>

    <!-- 底部操作 -->
    <view v-if="!builtin" class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
