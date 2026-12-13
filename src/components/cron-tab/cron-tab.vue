<script lang="ts" setup>
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, reactive, ref, watch } from 'vue'

type CronFieldKey = 'second' | 'minute' | 'hour' | 'day' | 'month' | 'week' | 'year'

interface CronItem {
  type: string // 写法：-1 忽略，0 任意值，1 范围，2 间隔，3 指定，4 最后，5 不指定
  range: { start: number | string, end: number | string }
  loop: { start: number, end: number | string }
  appoint: string[]
  last?: string
}

const props = withDefaults(defineProps<{
  modelValue?: string // Cron 表达式，为空时输入框显示占位
  shortcuts?: { text: string, value: string }[] // 追加在内置预设之后的快捷选项
  placeholder?: string // 输入框占位
}>(), {
  modelValue: '',
  shortcuts: () => [],
  placeholder: '请输入 CRON 表达式',
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const toast = useToast()
const actionVisible = ref(false)
const dialogVisible = ref(false)
const activeTab = ref<CronFieldKey>('second')
const options = computed(() => [
  { text: '每分钟', value: '0 * * * * ?' },
  { text: '每小时', value: '0 0 * * * ?' },
  { text: '每天零点', value: '0 0 0 * * ?' },
  { text: '每月一号零点', value: '0 0 0 1 * ?' },
  { text: '每月最后一天零点', value: '0 0 0 L * ?' },
  { text: '每周星期日零点', value: '0 0 0 ? * 1' },
  ...props.shortcuts,
  { text: '自定义', value: 'custom' },
]) // 生成器选项，与 PC 端相同
const actions = computed(() => options.value.map(item => ({
  name: item.text,
  description: item.value === 'custom' ? undefined : item.value,
})))

const currentYear = new Date().getFullYear()
const MAX_YEAR = currentYear + 100 // Quartz 可触发的最大年份

/** 生成 min 到 max 的数字字符串 */
function getRange(min: number, max: number): string[] {
  return Array.from({ length: max - min + 1 }, (_, i) => String(min + i))
}

/** 新建秒到年的生成器状态：每次调用返回新对象，多实例互不共享 */
function createItem(rangeStart: number, loopStart: number, type = '0'): CronItem {
  return { type, range: { start: rangeStart, end: rangeStart + 1 }, loop: { start: loopStart, end: 1 }, appoint: [] }
}

const cronValue = reactive<Record<CronFieldKey, CronItem>>({
  second: createItem(1, 0),
  minute: createItem(1, 0),
  hour: createItem(1, 0),
  day: createItem(1, 1),
  month: createItem(1, 1),
  week: { type: '5', range: { start: '2', end: '3' }, loop: { start: 1, end: '2' }, last: '2', appoint: [] },
  year: createItem(currentYear, currentYear, '-1'),
}) // 各时间单位的生成器状态，默认值与 PC 端相同
const weekOptions = [
  { value: '1', label: '周日' },
  { value: '2', label: '周一' },
  { value: '3', label: '周二' },
  { value: '4', label: '周三' },
  { value: '5', label: '周四' },
  { value: '6', label: '周五' },
  { value: '7', label: '周六' },
] // Quartz 的周取值 1-7 对应周日到周六
const typeOptions = {
  base: [
    { value: '0', label: '任意值' },
    { value: '1', label: '范围' },
    { value: '2', label: '间隔' },
    { value: '3', label: '指定' },
  ],
  day: [
    { value: '0', label: '任意值' },
    { value: '1', label: '范围' },
    { value: '2', label: '间隔' },
    { value: '3', label: '指定' },
    { value: '4', label: '本月最后一天' },
    { value: '5', label: '不指定' },
  ],
  week: [
    { value: '0', label: '任意值' },
    { value: '1', label: '范围' },
    { value: '2', label: '间隔' },
    { value: '3', label: '指定' },
    { value: '4', label: '本月最后一周' },
    { value: '5', label: '不指定' },
  ],
  year: [
    { value: '-1', label: '忽略' },
    { value: '0', label: '任意值' },
    { value: '1', label: '范围' },
    { value: '2', label: '间隔' },
    { value: '3', label: '指定' },
  ],
}
const fields = [
  { key: 'second', label: '秒', min: 0, max: 59, loopMax: 59, loopStart: '秒开始，每', loopEnd: '秒执行一次', types: typeOptions.base, appoints: ['0', '5', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55', '59'] },
  { key: 'minute', label: '分钟', min: 0, max: 59, loopMax: 59, loopStart: '分钟开始，每', loopEnd: '分钟执行一次', types: typeOptions.base, appoints: ['0', '5', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55', '59'] },
  { key: 'hour', label: '小时', min: 0, max: 23, loopMax: 23, loopStart: '小时开始，每', loopEnd: '小时执行一次', types: typeOptions.base, appoints: getRange(0, 23) },
  { key: 'day', label: '日', min: 1, max: 31, loopMax: 31, loopStart: '号开始，每', loopEnd: '天执行一次', types: typeOptions.day, appoints: getRange(1, 31) },
  { key: 'month', label: '月', min: 1, max: 12, loopMax: 12, loopStart: '月开始，每', loopEnd: '月执行一次', types: typeOptions.base, appoints: getRange(1, 12) },
  { key: 'week', label: '周', min: 1, max: 7, loopMax: 7, loopStart: '', loopEnd: '', types: typeOptions.week, appoints: [] },
  { key: 'year', label: '年', min: 1970, max: MAX_YEAR, loopMax: Number.MAX_SAFE_INTEGER, loopStart: '年开始，每', loopEnd: '年执行一次', types: typeOptions.year, appoints: getRange(currentYear, currentYear + 10) },
] as const // 各时间单位的取值范围（与 PC 端、Quartz 一致：间隔可为 0，年份 1970 到今年 +100，年份间隔不限）、文案和可选值
const weekAppointOptions = computed(() => [
  ...weekOptions,
  ...cronValue.week.appoint
    .filter(item => !weekOptions.some(option => option.value === item))
    .map(item => ({ value: item, label: item })),
]) // 周「指定」的可选值，规则同 appointOptions
const expression = computed(() => {
  const year = formatField('year')
  const parts = (['second', 'minute', 'hour', 'day', 'month', 'week'] as const).map(formatField)
  return year ? `${parts.join(' ')} ${year}` : parts.join(' ')
}) // 生成器当前产出的表达式

/** 生成单个时间单位的表达式片段，规则与 PC 端相同 */
function formatField(key: CronFieldKey): string {
  const item = cronValue[key]
  const empty = key === 'year' ? '' : '*'
  switch (item.type) {
    case '-1':
      return ''
    case '0':
      return '*'
    case '1':
      return `${item.range.start}-${item.range.end}`
    case '2':
      return key === 'week' ? `${item.loop.end}#${item.loop.start}` : `${item.loop.start}/${item.loop.end}`
    case '3':
      return item.appoint.length > 0 ? item.appoint.join(',') : empty
    case '4':
      return key === 'week' ? `${item.last}L` : 'L'
    case '5':
      return '?'
    default:
      return empty
  }
}

/** 手输表达式：统一转为字符串回传 */
function handleInput(value?: null | number | string) {
  emit('update:modelValue', String(value ?? ''))
}

/** 「指定」的可选值：生成器之外的原样片段（如 L-3、15W、JAN）追加在后，回显与确认都保持原文 */
function appointOptions(options: readonly string[], appoint: string[]) {
  return [...options, ...appoint.filter(item => !options.includes(item))]
}

/** 选择生成器：自定义打开弹窗，其余预设直接回填表达式 */
function handleSelect({ index }: { index: number }) {
  const value = options.value[index]?.value
  if (!value) return
  if (value === 'custom') {
    open()
    return
  }
  emit('update:modelValue', value)
}

/** 打开生成器弹窗 */
function open() {
  set()
  activeTab.value = 'second'
  dialogVisible.value = true
}

/**
 * 解析秒、分、时、日、月、年的数值写法
 *
 * 生成器表示不了的写法（星号间隔、1-5/2、15W、L-3、JAN 等）及超出数值框范围的值原样放进「指定」，确认时照原文输出
 */
function parseField(key: Exclude<CronFieldKey, 'week'>, value: string) {
  const item = cronValue[key]
  const { min, max, loopMax } = fields.find(field => field.key === key)!
  const [start = -1, end = -1] = value.split(/[-/]/).map(Number)
  const startInRange = start >= min && start <= max
  if (value === '*') {
    item.type = '0'
  } else if (/^\d+-\d+$/.test(value) && startInRange && end >= min && end <= max) {
    item.type = '1'
    item.range.start = start
    item.range.end = end
  } else if (/^\d+\/\d+$/.test(value) && startInRange && end <= loopMax) {
    item.type = '2'
    item.loop.start = start
    item.loop.end = end
  } else {
    item.type = '3'
    item.appoint = value.split(',')
  }
}

/** 按当前表达式回显生成器 */
function set() {
  let arr = (props.modelValue || '* * * * * ?').trim().split(/\s+/)
  // 简单检查
  if (arr.length < 6) {
    toast.warning('cron表达式错误，已转换为默认表达式')
    arr = '* * * * * ?'.split(' ')
  }
  const [second, minute, hour, day, month, week, year] = arr as [string, string, string, string, string, string, string?]
  parseField('second', second)
  parseField('minute', minute)
  parseField('hour', hour)
  // 日：L 为本月最后一天，? 为不指定
  if (day === 'L') {
    cronValue.day.type = '4'
  } else if (day === '?') {
    cronValue.day.type = '5'
  } else {
    parseField('day', day)
  }
  parseField('month', month)
  // 周：1-7 对应周日到周六；单独的 L（Quartz 视为周六）等其它写法放进「指定」
  if (week === '*') {
    cronValue.week.type = '0'
  } else if (week === '?') {
    cronValue.week.type = '5'
  } else if (/^[1-7]-[1-7]$/.test(week)) {
    const [start, end] = week.split('-')
    cronValue.week.type = '1'
    cronValue.week.range.start = start
    cronValue.week.range.end = end
  } else if (/^[1-7]#[1-5]$/.test(week)) {
    const [weekday, nth] = week.split('#')
    cronValue.week.type = '2'
    cronValue.week.loop.start = Number(nth)
    cronValue.week.loop.end = weekday
  } else if (/^[1-7]L$/.test(week)) {
    cronValue.week.type = '4'
    cronValue.week.last = week.slice(0, -1)
  } else {
    cronValue.week.type = '3'
    cronValue.week.appoint = week.split(',')
  }
  // 年：省略时为忽略
  if (year) {
    parseField('year', year)
  } else {
    cronValue.year.type = '-1'
  }
}

/** 确认生成器结果 */
function submit() {
  emit('update:modelValue', expression.value)
  dialogVisible.value = false
}

/** 日和周互斥：一方指定时，另一方改为不指定 */
watch(() => cronValue.week.type, (value) => {
  if (value !== '5') {
    cronValue.day.type = '5'
  }
})
watch(() => cronValue.day.type, (value) => {
  if (value !== '5') {
    cronValue.week.type = '5'
  }
})
</script>

<template>
  <!-- 表达式输入：可直接手输完整表达式 -->
  <wd-input
    :model-value="modelValue"
    clearable
    :placeholder="placeholder"
    @update:model-value="handleInput"
  >
    <template #suffix>
      <wd-button size="small" variant="plain" @click="actionVisible = true">
        生成器
      </wd-button>
    </template>
  </wd-input>

  <!-- 生成器预设 -->
  <wd-action-sheet
    v-model="actionVisible"
    :actions="actions"
    cancel-text="取消"
    root-portal
    @select="handleSelect"
  />

  <!-- 自定义生成器 -->
  <wd-popup
    v-model="dialogVisible"
    position="bottom"
    root-portal
    custom-style="border-radius: 24rpx 24rpx 0 0;"
  >
    <view class="bg-white pb-[calc(24rpx+env(safe-area-inset-bottom))]">
      <view class="flex items-center justify-between px-28rpx pt-28rpx">
        <text class="text-32rpx text-[#333] font-semibold">cron规则生成器</text>
        <wd-icon name="close" size="36rpx" color="#999" @click="dialogVisible = false" />
      </view>
      <view class="mx-28rpx mt-20rpx break-all rounded-12rpx bg-[#f7f7f7] px-20rpx py-16rpx text-28rpx text-[#333]">
        {{ expression }}
      </view>
      <wd-tabs v-model="activeTab" slidable="always">
        <wd-tab v-for="field in fields" :key="field.key" :name="field.key" :title="field.label">
          <scroll-view scroll-y class="h-600rpx">
            <view class="px-28rpx py-20rpx">
              <view class="text-24rpx text-[#999]">
                当前：{{ formatField(field.key) || '（忽略）' }}
              </view>
              <!-- 写法 -->
              <wd-radio-group v-model="cronValue[field.key].type" type="button" custom-class="mt-16rpx flex flex-wrap gap-16rpx">
                <wd-radio v-for="item in field.types" :key="item.value" :value="item.value">
                  {{ item.label }}
                </wd-radio>
              </wd-radio-group>

              <!-- 周 -->
              <template v-if="field.key === 'week'">
                <template v-if="cronValue.week.type === '1'">
                  <view class="mt-24rpx text-26rpx text-[#666]">
                    从
                  </view>
                  <wd-radio-group v-model="cronValue.week.range.start" type="button" custom-class="mt-12rpx flex flex-wrap gap-12rpx">
                    <wd-radio v-for="item in weekOptions" :key="item.value" :value="item.value">
                      {{ item.label }}
                    </wd-radio>
                  </wd-radio-group>
                  <view class="mt-20rpx text-26rpx text-[#666]">
                    到
                  </view>
                  <wd-radio-group v-model="cronValue.week.range.end" type="button" custom-class="mt-12rpx flex flex-wrap gap-12rpx">
                    <wd-radio v-for="item in weekOptions" :key="item.value" :value="item.value">
                      {{ item.label }}
                    </wd-radio>
                  </wd-radio-group>
                </template>
                <template v-else-if="cronValue.week.type === '2'">
                  <view class="mt-24rpx flex items-center gap-12rpx text-26rpx text-[#666]">
                    <text>第</text>
                    <wd-input-number v-model="cronValue.week.loop.start" :min="1" :max="5" />
                    <text>周的</text>
                  </view>
                  <wd-radio-group v-model="cronValue.week.loop.end" type="button" custom-class="mt-12rpx flex flex-wrap gap-12rpx">
                    <wd-radio v-for="item in weekOptions" :key="item.value" :value="item.value">
                      {{ item.label }}
                    </wd-radio>
                  </wd-radio-group>
                </template>
                <wd-checkbox-group v-else-if="cronValue.week.type === '3'" v-model="cronValue.week.appoint" type="button" custom-class="mt-24rpx flex flex-wrap gap-12rpx">
                  <wd-checkbox v-for="item in weekAppointOptions" :key="item.value" :name="item.value">
                    {{ item.label }}
                  </wd-checkbox>
                </wd-checkbox-group>
                <wd-radio-group v-else-if="cronValue.week.type === '4'" v-model="cronValue.week.last" type="button" custom-class="mt-24rpx flex flex-wrap gap-12rpx">
                  <wd-radio v-for="item in weekOptions" :key="item.value" :value="item.value">
                    {{ item.label }}
                  </wd-radio>
                </wd-radio-group>
              </template>

              <!-- 秒、分、时、日、月、年 -->
              <template v-else>
                <view v-if="cronValue[field.key].type === '1'" class="mt-24rpx flex items-center gap-12rpx">
                  <wd-input-number v-model="cronValue[field.key].range.start" :min="field.min" :max="field.max" input-width="120rpx" />
                  <text class="text-26rpx text-[#666]">-</text>
                  <wd-input-number v-model="cronValue[field.key].range.end" :min="field.min" :max="field.max" input-width="120rpx" />
                </view>
                <view v-else-if="cronValue[field.key].type === '2'" class="mt-24rpx flex flex-wrap items-center gap-12rpx text-26rpx text-[#666]">
                  <wd-input-number v-model="cronValue[field.key].loop.start" :min="field.min" :max="field.max" input-width="120rpx" />
                  <text>{{ field.loopStart }}</text>
                  <wd-input-number v-model="cronValue[field.key].loop.end" :min="0" :max="field.loopMax" input-width="120rpx" />
                  <text>{{ field.loopEnd }}</text>
                </view>
                <wd-checkbox-group v-else-if="cronValue[field.key].type === '3'" v-model="cronValue[field.key].appoint" type="button" custom-class="mt-24rpx flex flex-wrap gap-12rpx">
                  <wd-checkbox v-for="item in appointOptions(field.appoints, cronValue[field.key].appoint)" :key="item" :name="item">
                    {{ item }}
                  </wd-checkbox>
                </wd-checkbox-group>
              </template>
            </view>
          </scroll-view>
        </wd-tab>
      </wd-tabs>
      <view class="flex gap-20rpx px-28rpx pt-16rpx">
        <wd-button custom-class="flex-1" variant="plain" @click="dialogVisible = false">
          取消
        </wd-button>
        <wd-button custom-class="flex-1" type="primary" @click="submit">
          确认
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>
