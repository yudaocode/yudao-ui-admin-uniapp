<template>
  <!-- 属性：对应 PC 端右侧属性栏；场景对象（当前帧的位置、动作、姿态、动作片段）或摄影机（机位、跟随） -->
  <view :key="renderKey" class="pb-24rpx">
    <!-- 摄影机 -->
    <wd-form v-if="selected === 'camera'" :model="camera">
      <view class="director-section">
        <view class="director-section__title">
          <text>摄影机 · 第 {{ frame }} 帧</text>
          <text class="text-24rpx text-[#999] font-normal">{{ document.camera.keys.length }} 个关键帧</text>
        </view>
        <view class="director-field">
          <view class="director-field__label">
            机位（米）
          </view>
          <DirectorVector :value="camera.position" @change="value => commit('patch-camera', { position: value })" />
        </view>
        <view class="director-field">
          <view class="director-field__label">
            拍摄目标（米）
          </view>
          <DirectorVector :value="camera.target" @change="value => commit('patch-camera', { target: value })" />
        </view>
        <view class="director-field">
          <view class="director-field__label">
            视角 {{ Math.round(camera.fov) }} 度
          </view>
          <wd-slider :model-value="Math.round(camera.fov)" :min="15" :max="100" @change="value => commit('patch-camera', { fov: Number(value) })" />
        </view>
        <view class="director-field">
          <view class="director-field__label">
            横滚 {{ Math.round(camera.roll) }} 度
          </view>
          <wd-slider :model-value="Math.round(camera.roll)" :min="-180" :max="180" @change="value => commit('patch-camera', { roll: Number(value) })" />
        </view>
      </view>
      <wd-cell-group border>
        <yd-form-picker
          :model-value="camera.ease || 'linear'"
          label="到下一关键帧"
          label-width="220rpx"
          :columns="EASE_COLUMNS"
          @update:model-value="value => commit('patch-camera', { ease: value })"
        />
        <yd-form-picker
          :model-value="document.camera.follow?.objectId || ''"
          label="跟随对象"
          label-width="220rpx"
          placeholder="不跟随"
          :columns="followColumns"
          @update:model-value="value => commit('follow', value || '')"
        />
        <template v-if="document.camera.follow">
          <wd-form-item title="跟随方式" title-width="220rpx" center>
            <wd-radio-group
              :model-value="document.camera.follow.mode"
              type="button"
              @update:model-value="value => commit('patch-follow', { mode: value })"
            >
              <wd-radio value="aim">
                只瞄准
              </wd-radio>
              <wd-radio value="follow">
                跟拍
              </wd-radio>
            </wd-radio-group>
          </wd-form-item>
          <wd-form-item title="瞄准高度（米）" title-width="220rpx" center>
            <wd-input-number
              :model-value="document.camera.follow.height"
              :min="0"
              :max="3"
              :step="0.1"
              :precision="1"
              :immediate-change="false"
              :update-on-init="false"
              @change="({ value }) => commit('patch-follow', { height: Number(value) })"
            />
          </wd-form-item>
        </template>
      </wd-cell-group>
      <view class="director-section">
        <DirectorKeys :keys="document.camera.keys" :frame="frame" :disabled="false" @seek="value => emit('seek', value)" @move="handleMoveKey" @delete="emit('delete-key')" />
      </view>
    </wd-form>

    <!-- 场景对象 -->
    <wd-form v-else-if="object" :model="object">
      <view class="director-section">
        <view class="director-section__title">
          <text>{{ directorKinds[object.kind] }}</text>
          <view class="flex gap-24rpx text-26rpx font-normal">
            <text class="text-[#1677ff]" @click="emit('duplicate')">复制</text>
            <text :class="object.locked ? 'text-[#ccc]' : 'text-[#f5222d]'" @click="!object.locked && emit('remove')">删除</text>
          </view>
        </view>
        <view v-if="object.locked" class="mb-12rpx rounded-8rpx bg-[#fff7e6] px-20rpx py-12rpx text-24rpx text-[#fa8c16]">
          已锁定：可查看属性，解锁后再调整
        </view>
      </view>
      <wd-cell-group border>
        <wd-form-item title="名称" title-width="180rpx">
          <wd-input
            :model-value="object.name"
            :maxlength="100"
            :disabled="object.locked"
            placeholder="请输入名称"
            @blur="({ value }) => commit('patch-object', { name: String(value ?? '').trim() || object!.name })"
          />
        </wd-form-item>
        <wd-form-item title="显示" title-width="180rpx" center>
          <wd-switch :model-value="object.visible" size="40rpx" @change="({ value }) => commit('patch-object', { visible: !!value })" />
        </wd-form-item>
        <wd-form-item title="锁定" title-width="180rpx" center>
          <wd-switch :model-value="object.locked" size="40rpx" @change="({ value }) => commit('patch-object', { locked: !!value })" />
        </wd-form-item>
      </wd-cell-group>
      <view class="director-section">
        <view class="director-field">
          <view class="director-field__label">
            颜色 {{ object.color }}
          </view>
          <view class="flex flex-wrap gap-16rpx">
            <view
              v-for="color in colors"
              :key="color"
              class="h-48rpx w-48rpx rounded-8rpx"
              :class="color.toLowerCase() === object.color.toLowerCase() ? 'border-4rpx border-[#1677ff] border-solid' : 'border-2rpx border-[#ddd] border-solid'"
              :style="{ background: color }"
              @click="!object.locked && commit('patch-object', { color })"
            />
          </view>
        </view>
        <view class="director-field">
          <view class="director-field__label">
            缩放
          </view>
          <DirectorVector :value="object.scale" :min="0.1" :max="20" :disabled="object.locked" @change="value => commit('patch-object', { scale: value })" />
        </view>
        <view class="director-section__title mt-16rpx">
          <text>第 {{ frame }} 帧</text>
        </view>
        <view class="director-field">
          <view class="director-field__label">
            位置（米）
          </view>
          <DirectorVector :value="key.position" :disabled="object.locked" @change="value => commit('patch-key', { position: value })" />
        </view>
        <view class="director-field">
          <view class="director-field__label">
            朝向 {{ Math.round(key.yaw) }} 度
          </view>
          <wd-slider
            :model-value="Math.round(key.yaw)"
            :min="-180"
            :max="180"
            :disabled="object.locked"
            @change="value => commit('patch-key', { yaw: Number(value) })"
          />
        </view>
      </view>
      <wd-cell-group border>
        <yd-form-picker
          v-if="object.kind === 'actor'"
          :model-value="key.action"
          label="基础动作"
          label-width="220rpx"
          :columns="ACTION_COLUMNS"
          :disabled="object.locked"
          @update:model-value="value => commit('patch-key', { action: value })"
        />
        <yd-form-picker
          :model-value="key.ease || 'linear'"
          label="插值"
          label-width="220rpx"
          :columns="EASE_COLUMNS"
          :disabled="object.locked"
          @update:model-value="value => commit('patch-key', { ease: value })"
        />
      </wd-cell-group>
      <view class="director-section">
        <DirectorKeys :keys="object.keys" :frame="frame" :disabled="object.locked" @seek="value => emit('seek', value)" @move="handleMoveKey" @delete="emit('delete-key')" />
      </view>

      <!-- 人物：朝向、注视、姿态、动作片段 -->
      <template v-if="object.kind === 'actor'">
        <wd-cell-group border>
          <wd-form-item title="自动转身" title-width="220rpx" center>
            <view class="flex items-center justify-end gap-12rpx">
              <text class="text-24rpx text-[#999]">沿移动方向</text>
              <wd-switch
                :model-value="!!object.autoFace"
                size="40rpx"
                :disabled="object.locked"
                @change="({ value }) => commit('patch-object', { autoFace: !!value })"
              />
            </view>
          </wd-form-item>
          <yd-form-picker
            :model-value="object.lookAtId || ''"
            label="注视对象"
            label-width="220rpx"
            placeholder="不注视"
            :columns="lookAtColumns"
            :disabled="object.locked"
            @update:model-value="value => commit('patch-object', { lookAtId: value || undefined })"
          />
          <yd-form-picker
            :model-value="joint"
            label="关节"
            label-width="220rpx"
            :columns="JOINT_COLUMNS"
            @update:model-value="value => emit('joint', value)"
          />
        </wd-cell-group>
        <view class="director-section">
          <view class="director-field">
            <view class="director-field__label">
              {{ directorJoints[joint] }} · 角度 X / Y / Z（度）
            </view>
            <DirectorVector
              :value="key.pose?.[joint] || [0, 0, 0]"
              :min="-180"
              :max="180"
              :step="5"
              :precision="0"
              :disabled="object.locked"
              @change="value => commit('joint-rotation', joint, value)"
            />
          </view>
          <view class="flex gap-16rpx">
            <wd-button class="flex-1" size="small" variant="plain" @click="emit('copy-pose')">
              复制姿态
            </wd-button>
            <wd-button class="flex-1" size="small" variant="plain" :disabled="!canPaste || object.locked" @click="emit('paste-pose')">
              粘贴姿态
            </wd-button>
            <wd-button class="flex-1" size="small" variant="plain" :disabled="object.locked" @click="emit('mirror-pose')">
              左右镜像
            </wd-button>
          </view>

          <view class="director-section__title mt-24rpx">
            <text>动作片段（{{ object.clips?.length || 0 }}）</text>
          </view>
          <view class="mb-16rpx flex items-center gap-16rpx">
            <view class="min-w-0 flex-1">
              <wd-cell-group border>
                <yd-form-picker v-model="clipAction" label="动作" label-width="120rpx" :columns="ACTION_COLUMNS" />
              </wd-cell-group>
            </view>
            <wd-button size="small" :disabled="object.locked" @click="emit('add-clip', clipAction)">
              从当前帧添加
            </wd-button>
          </view>
          <view
            v-for="clip in object.clips || []"
            :key="clip.id"
            class="mb-12rpx rounded-8rpx p-16rpx"
            :class="clip.id === selectedClip ? 'border-2rpx border-[#1677ff] border-solid bg-[#f0f7ff]' : 'border-2rpx border-[#eee] border-solid'"
          >
            <view class="mb-8rpx flex items-center justify-between text-26rpx">
              <text class="text-[#333]" @click="emit('select-clip', clip.id)">
                {{ directorActions[clip.action] }} · {{ clip.start }}–{{ clip.end }} 帧
              </text>
              <text :class="object.locked ? 'text-[#ccc]' : 'text-[#f5222d]'" @click="!object.locked && emit('remove-clip', clip.id)">删除</text>
            </view>
            <view class="grid grid-cols-3 gap-8rpx">
              <view v-for="field in CLIP_FIELDS" :key="field.key" class="flex flex-col items-center">
                <wd-input-number
                  :model-value="clip[field.key]"
                  :min="field.min"
                  :max="field.key === 'end' ? end + 1 : field.max"
                  :step="field.step"
                  :precision="field.precision"
                  :disabled="object.locked"
                  :immediate-change="false"
                  :update-on-init="false"
                  input-width="88rpx"
                  @change="({ value }) => commit('patch-clip', clip.id, { [field.key]: Number(value) })"
                />
                <text class="mt-4rpx text-20rpx text-[#999]">{{ field.label }}</text>
              </view>
            </view>
          </view>
          <view v-if="!object.clips?.length" class="text-24rpx text-[#999]">
            在时间轴上叠加动作，速度、幅度和过渡可分别调整
          </view>
        </view>
      </template>
    </wd-form>

    <view v-else class="px-48rpx py-80rpx text-center text-26rpx text-[#999]">
      在俯视图或场景列表中选择对象、摄影机
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { ActionClip, CameraKey, DirectorAction, DirectorDocument, DirectorJoint, ObjectKey, Vec3 } from '../director'
import { computed, nextTick, ref } from 'vue'
import {
  cameraAt,
  directorActions,
  directorEases,
  directorJoints,
  directorKinds,
  objectAt,
  totalFrames,
} from '../director'
import DirectorKeys from './director-keys.vue'
import DirectorVector from './director-vector.vue'

const props = defineProps<{
  document: DirectorDocument // 导演工程
  selected: string // 选中的对象编号，摄影机为 camera
  frame: number // 当前帧
  joint: DirectorJoint // 当前关节
  selectedClip: string // 选中的动作片段
  canPaste: boolean // 是否有复制的姿态
}>()

const emit = defineEmits<{
  'patch-object': [patch: Record<string, any>] // 修改对象
  'patch-key': [patch: Partial<ObjectKey>] // 修改对象当前帧
  'patch-camera': [patch: Partial<CameraKey>] // 修改摄影机当前帧
  'delete-key': [] // 删除当前帧的关键帧
  'move-key': [from: number, to: number, copy: boolean] // 移动、复制关键帧
  'remove': [] // 删除对象
  'duplicate': [] // 复制对象
  'joint': [joint: DirectorJoint] // 切换关节
  'joint-rotation': [joint: DirectorJoint, rotation: Vec3] // 修改关节角度
  'copy-pose': []
  'paste-pose': []
  'mirror-pose': []
  'add-clip': [action: DirectorAction] // 从当前帧添加动作片段
  'patch-clip': [id: string, patch: Partial<ActionClip>] // 修改动作片段
  'remove-clip': [id: string] // 删除动作片段
  'select-clip': [id: string] // 选择动作片段
  'follow': [objectId: string] // 摄影机跟随：空为不跟随
  'patch-follow': [patch: Record<string, any>] // 修改跟随参数
  'seek': [frame: number] // 跳到某一帧
}>()

const EASE_COLUMNS = Object.entries(directorEases).map(([value, label]) => ({ label, value }))
const ACTION_COLUMNS = Object.entries(directorActions).map(([value, label]) => ({ label, value }))
const JOINT_COLUMNS = Object.entries(directorJoints).map(([value, label]) => ({ label, value }))
const CLIP_FIELDS: { key: 'start' | 'end' | 'blend' | 'speed' | 'strength', label: string, min: number, max: number, step: number, precision: number }[] = [ // 动作片段的数值字段
  { key: 'start', label: '开始帧', min: 0, max: 1440, step: 1, precision: 0 },
  { key: 'end', label: '结束帧', min: 1, max: 1440, step: 1, precision: 0 },
  { key: 'blend', label: '过渡帧', min: 0, max: 720, step: 1, precision: 0 },
  { key: 'speed', label: '速度', min: 0.25, max: 3, step: 0.05, precision: 2 },
  { key: 'strength', label: '幅度', min: 0, max: 1.5, step: 0.05, precision: 2 },
]
const PALETTE = ['#e9edf3', '#b9c5d5', '#8bafdf', '#4f759d', '#b49878', '#927a63', '#e2b4b4', '#9ccc9c', '#f2d388', '#526577'] // 常用颜色

const clipAction = ref<DirectorAction>('walk') // 新增动作片段的动作
const renderKey = ref(0) // 提交后重建输入：校验未通过（工程未变）时回到实际值

const end = computed(() => totalFrames(props.document) - 1)
const object = computed(() => props.document.objects.find(item => item.id === props.selected))
const key = computed(() => objectAt(object.value!, props.frame))
const camera = computed(() => cameraAt(props.document, props.frame))
const colors = computed(() => object.value && !PALETTE.includes(object.value.color) ? [object.value.color, ...PALETTE] : PALETTE)
const lookAtColumns = computed(() => [
  { label: '不注视', value: '' },
  ...props.document.objects.filter(item => item.id !== props.selected).map(item => ({ label: item.name, value: item.id })),
])
const followColumns = computed(() => [
  { label: '不跟随', value: '' },
  ...props.document.objects.map(item => ({ label: item.name, value: item.id })),
])

/** 提交修改：父页面校验并更新工程后，重建输入 */
function commit(event: any, ...args: any[]) {
  (emit as any)(event, ...args)
  nextTick(() => renderKey.value++)
}

function handleMoveKey(from: number, to: number, copy: boolean) {
  emit('move-key', from, to, copy)
}
</script>

<style lang="scss" scoped>
.director-section {
  padding: 16rpx 24rpx;
  background: #fff;
}

.director-section__title {
  display: flex;
  margin-bottom: 12rpx;
  font-size: 28rpx;
  font-weight: 600;
  color: #333;
  align-items: center;
  justify-content: space-between;
}

.director-field {
  margin-bottom: 20rpx;
}

.director-field__label {
  margin-bottom: 8rpx;
  font-size: 26rpx;
  color: #666;
}
</style>
