<!-- 转发到 Topic 的配置表单 -->
<script lang="ts" setup>
import type { IotDataSinkTopicConfig } from '@/api/iot/rule/data/sink'

import { computed } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import ProductFormPicker from '@/pages-iot/product/product/components/product-form-picker.vue'
import { getBroadcastTopic } from '@/pages-iot/utils'

import ConfigTip from './config-tip.vue'

const config = defineModel<IotDataSinkTopicConfig>({ required: true })

const toast = useToast()
const topic = computed(() => getBroadcastTopic(config.value.productId, config.value.topicSuffix))

/** 复制完整 Topic */
function handleCopy() {
  uni.setClipboardData({
    data: topic.value,
    success: () => toast.success('复制成功'),
  })
}
</script>

<template>
  <ProductFormPicker v-model="config.productId" label="所属产品" placeholder="请选择 Topic 所属产品" />
  <wd-form-item title="Topic 后缀" title-width="200rpx" center>
    <wd-input v-model="config.topicSuffix" placeholder="如：env/temperature" :maxlength="128" clearable>
      <template #suffix>
        <view class="ml-12rpx flex items-center">
          <ConfigTip content="同租户的 MQTT、EMQX 设备订阅后就能收到。平台不补发离线期间的消息。" />
        </view>
      </template>
    </wd-input>
  </wd-form-item>
  <wd-form-item v-if="topic" title="完整 Topic" title-width="200rpx" center>
    <view class="flex items-center gap-12rpx">
      <text class="min-w-0 flex-1 break-all">{{ topic }}</text>
      <wd-button size="small" variant="plain" @click="handleCopy">
        复制
      </wd-button>
    </view>
  </wd-form-item>
</template>
