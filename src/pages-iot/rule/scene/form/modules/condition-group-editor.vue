<script lang="ts" setup>
import type { IotProductRespVO } from '@/api/iot/product/product'
import type { IotSceneRuleTriggerCondition } from '@/api/iot/rule/scene'

import { ref, watch } from 'vue'

import {
  IotRuleSceneTriggerConditionParameterOperatorEnum,
  IotRuleSceneTriggerConditionTypeEnum,
} from '@/utils/constants'

import ConditionItem from './condition-item.vue'

const props = defineProps<{ modelValue?: IotSceneRuleTriggerCondition[][], productOptions: IotProductRespVO[] }>()
const emit = defineEmits<{ (e: 'update:modelValue', value: IotSceneRuleTriggerCondition[][]): void }>()

const MAX_GROUPS = 3
const MAX_CONDITIONS = 3
const groups = ref<IotSceneRuleTriggerCondition[][]>(cloneGroups(props.modelValue || [])) // 本地条件组

/** 创建默认条件 */
function createCondition(): IotSceneRuleTriggerCondition {
  return {
    type: IotRuleSceneTriggerConditionTypeEnum.DEVICE_PROPERTY,
    productId: undefined,
    deviceId: undefined,
    identifier: undefined,
    operator: IotRuleSceneTriggerConditionParameterOperatorEnum.EQUALS.value,
    param: '',
  }
}

/** 克隆条件组 */
function cloneGroups(value: IotSceneRuleTriggerCondition[][]) {
  return value.map(group => group.map(condition => ({ ...condition })))
}

/** 判断条件组是否一致 */
function isSameGroups(left?: IotSceneRuleTriggerCondition[][], right?: IotSceneRuleTriggerCondition[][]) {
  return JSON.stringify(left || []) === JSON.stringify(right || [])
}

watch(
  () => props.modelValue,
  (value) => {
    const nextGroups = cloneGroups(value || [])
    if (!isSameGroups(nextGroups, groups.value)) {
      groups.value = nextGroups
    }
  },
  { deep: true },
)

watch(
  groups,
  (value) => {
    const nextGroups = cloneGroups(value)
    if (!isSameGroups(nextGroups, props.modelValue)) {
      emit('update:modelValue', nextGroups)
    }
  },
  { deep: true },
)

/** 添加条件组 */
function handleGroupAdd() {
  if (groups.value.length >= MAX_GROUPS) {
    return
  }
  groups.value.push([createCondition()])
}

/** 移除条件组 */
function handleGroupRemove(groupIndex: number) {
  groups.value.splice(groupIndex, 1)
}

/** 添加条件 */
function handleConditionAdd(groupIndex: number) {
  const group = groups.value[groupIndex]
  if (group.length >= MAX_CONDITIONS) {
    return
  }
  group.push(createCondition())
}

/** 移除条件 */
function handleConditionRemove(groupIndex: number, conditionIndex: number) {
  groups.value[groupIndex].splice(conditionIndex, 1)
}

/** 更新条件 */
function updateCondition(groupIndex: number, conditionIndex: number, condition: IotSceneRuleTriggerCondition) {
  groups.value[groupIndex][conditionIndex] = condition
}
</script>

<template>
  <view class="mt-16rpx bg-white px-24rpx py-20rpx">
    <view class="mb-12rpx flex items-center justify-between">
      <view>
        <view class="text-28rpx text-[#333] font-semibold">
          附加条件组
        </view>
        <view class="mt-4rpx text-24rpx text-[#999]">
          组间为或，组内为且
        </view>
      </view>
      <wd-button size="small" type="primary" variant="plain" :disabled="groups.length >= MAX_GROUPS" @click="handleGroupAdd">
        + 添加组
      </wd-button>
    </view>

    <view v-if="groups.length === 0" class="rounded-8rpx bg-[#f7f8fa] px-20rpx py-24rpx text-center text-26rpx text-[#999]">
      暂无附加条件
    </view>

    <view v-for="(group, groupIndex) in groups" :key="groupIndex" class="mb-16rpx">
      <view class="border border-[#f2f3f5] rounded-8rpx bg-white">
        <view class="flex items-center justify-between border-b border-[#f2f3f5] px-20rpx py-14rpx">
          <view>
            <text class="text-27rpx text-[#333] font-medium">子条件组 {{ groupIndex + 1 }}</text>
            <text class="ml-12rpx text-24rpx text-[#999]">组内条件为且</text>
          </view>
          <text class="text-26rpx text-[#fa4350]" @click="handleGroupRemove(groupIndex)">删除组</text>
        </view>
        <view class="p-16rpx">
          <ConditionItem
            v-for="(condition, conditionIndex) in group"
            :key="conditionIndex"
            :condition="condition"
            :product-options="productOptions"
            :index="conditionIndex"
            @update:condition="updateCondition(groupIndex, conditionIndex, $event)"
            @remove="handleConditionRemove(groupIndex, conditionIndex)"
          />
          <wd-button
            v-if="group.length < MAX_CONDITIONS"
            size="small"
            type="primary"
            variant="plain"
            @click="handleConditionAdd(groupIndex)"
          >
            + 添加条件
          </wd-button>
        </view>
      </view>
      <view v-if="groupIndex < groups.length - 1" class="py-12rpx text-center text-24rpx text-[#999]">
        或
      </view>
    </view>
  </view>
</template>
