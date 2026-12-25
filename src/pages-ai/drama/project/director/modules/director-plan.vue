<script lang="ts" setup>
import type { DirectorDocument, Vec3 } from '../director'

import { computed, getCurrentInstance, onMounted, ref } from 'vue'

import { cameraAt, getDirectorFootprint, objectAt } from '../director'

const props = defineProps<{
  document: DirectorDocument // 导演工程
  frame: number // 当前帧
  selected: string // 选中的对象编号，摄影机为 camera
  guides: boolean // 是否显示辅助线
  locked: boolean // 是否禁止拖动：加载、播放中
}>()

const emit = defineEmits<{
  select: [id: string] // 选择对象、摄影机
  move: [id: string, position: Vec3] // 拖动结束：对象编号，或 camera 机位、target 拍摄目标
}>()

const PLAN_HEIGHT_RATIO = 0.56 // 俯视图高宽比
const MIN_SPAN = 8 // 最小可视宽度（米）
const MARGIN = 1.5 // 四周留白（米）

const instance = getCurrentInstance()
const planWidth = ref(0) // 俯视图宽度（px），用于拖动换算与网格
const drag = ref<{ id: string, start: Vec3, x: number, y: number, dx: number, dz: number }>()

const camera = computed(() => cameraAt(props.document, props.frame))

const bounds = computed(() => {
  const xs: number[] = []
  const zs: number[] = []
  const add = (position: Vec3) => {
    xs.push(position[0])
    zs.push(position[2])
  }
  props.document.objects.forEach(item => item.keys.forEach(key => add(key.position)))
  props.document.camera.keys.forEach((key) => {
    add(key.position)
    add(key.target)
  })
  add(camera.value.position)
  add(camera.value.target)
  const minX = Math.min(...xs) - MARGIN
  const maxX = Math.max(...xs) + MARGIN
  const minZ = Math.min(...zs) - MARGIN
  const maxZ = Math.max(...zs) + MARGIN
  let spanX = Math.max(MIN_SPAN, maxX - minX)
  let spanZ = maxZ - minZ
  if (spanZ < spanX * PLAN_HEIGHT_RATIO) {
    spanZ = spanX * PLAN_HEIGHT_RATIO
  } else {
    spanX = spanZ / PLAN_HEIGHT_RATIO
  }
  const centerX = (minX + maxX) / 2
  const centerZ = (minZ + maxZ) / 2
  return {
    minX: centerX - spanX / 2,
    minZ: centerZ - spanZ / 2,
    spanX,
    spanZ,
  }
}) // 可视范围：覆盖全部关键帧与机位，不随播放跳动；按高宽比补齐，两个方向的比例一致

const planStyle = computed(() => {
  const style: Record<string, string> = { height: `${Math.round(PLAN_HEIGHT_RATIO * 702)}rpx` }
  if (props.guides && planWidth.value) {
    const meter = planWidth.value / bounds.value.spanX
    style.backgroundImage = 'linear-gradient(#d6dee8 1px, transparent 1px), linear-gradient(90deg, #d6dee8 1px, transparent 1px)'
    style.backgroundSize = `${meter}px ${meter}px`
    style.backgroundPosition = `${-bounds.value.minX * meter}px ${-bounds.value.minZ * meter}px`
  }
  return style
})

const selectedObject = computed(() => props.document.objects.find(item => item.id === props.selected))

const halfFov = computed(() => {
  const aspect = props.document.aspect === '16:9' ? 16 / 9 : 9 / 16
  return Math.atan(Math.tan((camera.value.fov * Math.PI) / 360) * aspect) * 180 / Math.PI
}) // 视野的一半（度）：工程中的视角为垂直视角，按画幅换算为水平视角

const dragPosition = computed<Vec3 | undefined>(() => drag.value
  ? [drag.value.start[0] + drag.value.dx, drag.value.start[1], drag.value.start[2] + drag.value.dz]
  : undefined)

/** X 坐标换算为平面图横向百分比 */
function percentX(x: number) {
  return `${((x - bounds.value.minX) / bounds.value.spanX) * 100}%`
}

/** Z 坐标换算为平面图纵向百分比 */
function percentZ(z: number) {
  return `${((z - bounds.value.minZ) / bounds.value.spanZ) * 100}%`
}

/** 计算点位在平面图中的定位样式 */
function pointStyle(x: number, z: number) {
  return {
    left: percentX(x),
    top: percentZ(z),
  }
}

/** 从 from 指向 to 的线段，可按角度偏转（视野边线） */
function lineStyle(from: Vec3, to: Vec3, offset: number) {
  const [fromX, fromZ] = dragged('camera', from)
  const [toX, toZ] = dragged('target', to)
  const dx = toX - fromX
  const dz = toZ - fromZ
  const length = Math.hypot(dx, dz)
  const angle = (Math.atan2(dz, dx) * 180) / Math.PI + offset
  return {
    left: percentX(fromX),
    top: percentZ(fromZ),
    width: `${(length / bounds.value.spanX) * 100}%`,
    transform: `rotate(${angle}deg)`,
  }
}

/** 拖动中的对象按拖动位置绘制 */
function dragged(id: string, position: Vec3): [number, number] {
  return drag.value?.id === id ? [dragPosition.value![0], dragPosition.value![2]] : [position[0], position[2]]
}

const items = computed(() => props.document.objects.map((item) => {
  const key = objectAt(item, props.frame)
  const [width, depth] = getDirectorFootprint(item)
  const [x, z] = dragged(item.id, key.position)
  return {
    id: item.id,
    name: item.name,
    color: item.color,
    visible: item.visible,
    actor: item.kind === 'actor',
    position: key.position,
    style: {
      left: percentX(x),
      top: percentZ(z),
      width: `${Math.max(1.6, (width / bounds.value.spanX) * 100)}%`,
      height: `${Math.max(1.6 / PLAN_HEIGHT_RATIO, (depth / bounds.value.spanZ) * 100)}%`,
      transform: `translate(-50%, -50%) rotate(${-key.yaw}deg)`,
      zIndex: item.id === props.selected ? 3 : 2,
    },
  }
})) // 占地尺寸按可视范围换算为百分比；朝向按 yaw（俯视时逆时针）

/** 测量宽度：拖动换算与网格使用 */
function measure() {
  uni.createSelectorQuery()
    .in(instance?.proxy)
    .select('.director-plan')
    .boundingClientRect((rect) => {
      const width = (rect as UniApp.NodeInfo | undefined)?.width
      if (width) {
        planWidth.value = width
      }
    })
    .exec()
}

/** 获取触点坐标 */
function getTouch(event: any) {
  const touch = event.touches?.[0] || event.changedTouches?.[0]
  return touch ? { x: touch.clientX ?? touch.pageX, y: touch.clientY ?? touch.pageY } : undefined
}

/** 开始拖动：只拖动已选中的对象（或选中摄影机时的机位、拍摄目标） */
function handleTouchStart(event: any, id: string, position: Vec3) {
  const owner = id === 'target' ? 'camera' : id
  const object = props.document.objects.find(item => item.id === id)
  if (props.locked || owner !== props.selected || object?.locked) {
    return
  }
  const touch = getTouch(event)
  if (!touch) {
    return
  }
  measure()
  drag.value = { id, start: [...position] as Vec3, x: touch.x, y: touch.y, dx: 0, dz: 0 }
}

/** 拖动中：按触点位移换算偏移量 */
function handleTouchMove(event: any) {
  const touch = getTouch(event)
  if (!drag.value || !touch || !planWidth.value) {
    return
  }
  const meter = planWidth.value / bounds.value.spanX
  drag.value.dx = (touch.x - drag.value.x) / meter
  drag.value.dz = (touch.y - drag.value.y) / meter
}

/** 结束拖动：移动超过 0.05 米才提交，点击仍按选择处理 */
function handleTouchEnd() {
  const current = drag.value
  drag.value = undefined
  if (!current || Math.hypot(current.dx, current.dz) < 0.05) {
    return
  }
  const round = (value: number) => Math.round(Math.max(-100, Math.min(100, value)) * 100) / 100
  emit('move', current.id, [round(current.start[0] + current.dx), current.start[1], round(current.start[2] + current.dz)])
}

/** 初始化 */
onMounted(() => setTimeout(measure, 50))
</script>

<template>
  <!-- 俯视图：点选对象、摄影机，拖动选中的对象、机位或拍摄目标在地面（X / Z）移动 -->
  <view
    class="director-plan relative overflow-hidden rounded-12rpx bg-[#eef2f7]"
    :style="planStyle"
    @touchmove.stop.prevent="handleTouchMove"
    @touchend="handleTouchEnd"
    @touchcancel="drag = undefined"
  >
    <!-- 关键帧路径：选中对象的关键帧位置 -->
    <template v-if="guides && selectedObject">
      <view
        v-for="key in selectedObject.keys"
        :key="key.frame"
        class="absolute h-10rpx w-10rpx rounded-full bg-[#3a84de] opacity-50"
        :style="pointStyle(key.position[0], key.position[2])"
      />
    </template>

    <!-- 摄影机：机位到拍摄目标的连线、视野 -->
    <view class="director-plan__line bg-[#fa8c16]" :style="lineStyle(camera.position, camera.target, 0)" />
    <template v-if="guides">
      <view class="director-plan__line bg-[#fa8c16] opacity-40" :style="lineStyle(camera.position, camera.target, halfFov)" />
      <view class="director-plan__line bg-[#fa8c16] opacity-40" :style="lineStyle(camera.position, camera.target, -halfFov)" />
    </template>

    <!-- 场景对象：按占地尺寸与朝向绘制，前方带标记 -->
    <view
      v-for="item in items"
      :key="item.id"
      class="absolute"
      :style="item.style"
      @touchstart="event => handleTouchStart(event, item.id, item.position)"
      @click.stop="emit('select', item.id)"
    >
      <view
        class="director-plan__body"
        :class="[item.actor ? 'rounded-full' : 'rounded-4rpx', item.id === selected ? 'is-selected' : '', item.visible ? '' : 'opacity-30']"
        :style="{ background: item.color }"
      >
        <view class="director-plan__front" />
      </view>
    </view>
    <view
      v-for="item in items"
      :key="`${item.id}-label`"
      class="director-plan__label"
      :class="item.id === selected ? 'director-plan__label--active' : 'text-[#666]'"
      :style="pointStyle(item.position[0], item.position[2])"
    >
      {{ item.name }}
    </view>

    <!-- 拍摄目标、机位：选中对象时拍摄目标不响应触摸，避免挡住重叠在下方的对象 -->
    <view
      class="director-plan__marker border-[#fa8c16] bg-white"
      :class="selected === 'camera' ? 'is-selected' : selected ? 'pointer-events-none' : ''"
      :style="pointStyle(camera.target[0], camera.target[2])"
      @touchstart="event => handleTouchStart(event, 'target', camera.target)"
      @click.stop="emit('select', 'camera')"
    />
    <view
      class="director-plan__camera"
      :class="selected === 'camera' ? 'is-selected' : ''"
      :style="pointStyle(camera.position[0], camera.position[2])"
      @touchstart="event => handleTouchStart(event, 'camera', camera.position)"
      @click.stop="emit('select', 'camera')"
    >
      <wd-icon name="video-camera" size="28rpx" color="#fff" />
    </view>

    <!-- 比例与提示 -->
    <view class="absolute bottom-8rpx left-12rpx text-20rpx text-[#8c99a8]">
      俯视 · 宽 {{ bounds.spanX.toFixed(1) }} 米{{ document.camera.follow ? ' · 摄影机跟随中' : '' }}
    </view>
    <view v-if="drag" class="absolute right-12rpx top-8rpx rounded-8rpx bg-[rgba(0,0,0,0.55)] px-12rpx py-4rpx text-20rpx text-white">
      X {{ dragPosition![0].toFixed(2) }} · Z {{ dragPosition![2].toFixed(2) }}
    </view>
  </view>
</template>

<style lang="scss" scoped>
.director-plan__body {
  position: relative;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  border: 2rpx solid rgba(0, 0, 0, 0.25);

  &.is-selected {
    border: 4rpx solid #1677ff;
  }
}

/* 前方标记：白模朝向 +Z，俯视图中位于底边 */
.director-plan__front {
  position: absolute;
  bottom: -2rpx;
  left: 50%;
  width: 10rpx;
  height: 10rpx;
  border-radius: 50%;
  background: #1677ff;
  transform: translate(-50%, 50%);
}

.director-plan__label {
  position: absolute;
  z-index: 4;
  max-width: 160rpx;
  padding: 0 6rpx;
  overflow: hidden;
  font-size: 20rpx;
  white-space: nowrap;
  text-overflow: ellipsis;
  pointer-events: none;
  background: rgb(255 255 255 / 70%);
  border-radius: 4rpx;
  transform: translate(-50%, 18rpx);
}

.director-plan__label--active {
  z-index: 5;
  max-width: 280rpx;
  font-weight: 600;
  color: #1677ff;
  background: rgb(255 255 255 / 92%);
}

.director-plan__line {
  position: absolute;
  z-index: 1;
  height: 2rpx;
  transform-origin: 0 50%;
}

.director-plan__marker {
  position: absolute;
  z-index: 5;
  width: 24rpx;
  height: 24rpx;
  border-width: 4rpx;
  border-style: solid;
  border-radius: 50%;
  transform: translate(-50%, -50%);

  &.is-selected {
    box-shadow: 0 0 0 6rpx rgba(250, 140, 22, 0.3);
  }
}

.director-plan__camera {
  position: absolute;
  z-index: 5;
  display: flex;
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background: #fa8c16;
  align-items: center;
  justify-content: center;
  transform: translate(-50%, -50%);

  &.is-selected {
    box-shadow: 0 0 0 6rpx rgba(250, 140, 22, 0.3);
  }
}
</style>
