/**
 * AI 短剧 3D 导演：导演工程的文档结构、关键帧插值与校验，以及示例工程
 *
 * 与 PC 端读写同一份导演工程（/ai/drama/canvas/get-director、save-director），结构与校验规则须保持兼容；
 * 移动端不引入 three：关节姿态的四元数插值按 three 的 XYZ 欧拉角顺序用纯数学实现，结果一致
 */
import { newUuid } from '../canvas/canvas'

// ========== 类型与常量 ==========

export type Vec3 = [number, number, number]
export type DirectorKind = 'actor' | 'box' | 'wall' | 'door' | 'castle' | 'cannon'
export type DirectorAction = 'idle' | 'walk' | 'run' | 'wave' | 'sit' | 'reach' | 'point' | 'nod' | 'shakeHead' | 'crouch' | 'bow' | 'talk'
export type DirectorJoint
  = | 'pelvis'
    | 'torso'
    | 'head'
    | 'leftShoulder'
    | 'rightShoulder'
    | 'leftArm'
    | 'leftElbow'
    | 'rightArm'
    | 'rightElbow'
    | 'leftHand'
    | 'rightHand'
    | 'leftLeg'
    | 'leftKnee'
    | 'rightLeg'
    | 'rightKnee'
    | 'leftFoot'
    | 'rightFoot'
export type DirectorPose = Partial<Record<DirectorJoint, Vec3>> & { height?: number }
export type DirectorEase = 'linear' | 'smooth' | 'hold'

export interface ActionClip {
  id: string
  action: DirectorAction
  start: number
  end: number // 结束帧（不含）
  speed: number
  strength: number
  blend: number // 过渡帧数
}

export interface ObjectKey {
  frame: number
  position: Vec3
  yaw: number
  action: DirectorAction
  pose?: DirectorPose
  ease?: DirectorEase
}

export interface DirectorObject {
  id: string
  kind: DirectorKind
  name: string
  color: string
  scale: Vec3
  visible: boolean
  locked: boolean
  keys: ObjectKey[]
  clips?: ActionClip[]
  autoFace?: boolean // 沿移动方向自动转身
  lookAtId?: string // 注视对象
  grounded?: boolean
  quaternionPose?: boolean
  fireFrame?: number // 大炮：开炮时刻
  targetId?: string // 大炮：命中目标
}

export interface CameraKey {
  frame: number
  position: Vec3
  target: Vec3
  fov: number
  roll: number
  ease?: DirectorEase
}

export interface CameraFollow {
  objectId: string
  mode: 'aim' | 'follow'
  offset: Vec3
  height: number
}

export interface DirectorDocument {
  schema: 1
  fps: 24
  duration: number
  aspect: '16:9' | '9:16'
  objects: DirectorObject[]
  camera: { keys: CameraKey[], follow?: CameraFollow }
  markers?: { frame: number, label: string }[]
}

export const directorMaxDuration = 60

export const directorKinds: Record<DirectorKind, string> = {
  actor: '人物白模',
  box: '方块道具',
  wall: '墙体',
  door: '门框',
  castle: '城门城墙',
  cannon: '大炮白模',
}

export const directorActions: Record<DirectorAction, string> = {
  idle: '站立',
  walk: '行走',
  run: '奔跑',
  wave: '招手',
  sit: '坐姿',
  reach: '伸手',
  point: '指向',
  nod: '点头',
  shakeHead: '摇头',
  crouch: '下蹲',
  bow: '鞠躬',
  talk: '交谈手势',
}

export const directorJoints: Record<DirectorJoint, string> = {
  pelvis: '骨盆',
  torso: '躯干',
  head: '头部',
  leftShoulder: '左肩带',
  rightShoulder: '右肩带',
  leftArm: '左上臂',
  leftElbow: '左肘',
  rightArm: '右上臂',
  rightElbow: '右肘',
  leftHand: '左手腕',
  rightHand: '右手腕',
  leftLeg: '左大腿',
  leftKnee: '左膝',
  rightLeg: '右大腿',
  rightKnee: '右膝',
  leftFoot: '左脚踝',
  rightFoot: '右脚踝',
}

export const directorEases: Record<DirectorEase, string> = {
  linear: '匀速',
  smooth: '缓入缓出',
  hold: '保持后切换',
}

const JOINTS = Object.keys(directorJoints) as DirectorJoint[]
/** 判断对象是否有该字符串自有键 */
function has(record: object, key: unknown) {
  return typeof key === 'string' && Object.prototype.hasOwnProperty.call(record, key)
}

// ========== 核心操作：插值、校验、关键帧 ==========

/** 深拷贝导演数据 */
export function cloneDirector<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

/** 计算总帧数 */
export function totalFrames(doc: DirectorDocument) {
  return doc.duration * doc.fps
}

/** 创建空的导演文档 */
export function emptyDirector(): DirectorDocument {
  return {
    schema: 1,
    fps: 24,
    duration: 8,
    aspect: '16:9',
    objects: [],
    camera: { keys: [{ frame: 0, position: [5, 3, 7], target: [0, 1, 0], fov: 45, roll: 0 }] },
  }
}

/** 创建场景对象 */
export function newDirectorObject(kind: DirectorKind, count = 0): DirectorObject {
  return {
    id: newUuid(),
    kind,
    name: `${directorKinds[kind]} ${count + 1}`,
    color: kind === 'actor' ? '#e9edf3' : '#b9c5d5',
    visible: true,
    locked: false,
    scale: kind === 'wall' ? [4, 2.8, 0.2] : [1, 1, 1],
    keys: [{ frame: 0, position: [(count % 3) * 1.8, 0, 0], yaw: 0, action: 'idle' }],
  }
}

/** 所在区间：前一个关键帧、后一个关键帧，以及区间内的进度 */
function interval<T extends { frame: number }>(keys: T[], frame: number): [T, T, number] {
  const a = keys.slice().reverse().find(k => k.frame <= frame) || keys[0]
  const b = keys.find(k => k.frame > frame) || a
  return [a, b, a === b ? 0 : Math.max(0, (frame - a.frame) / (b.frame - a.frame))]
}

/** 数值线性插值 */
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

/** 三维向量线性插值 */
function vector(a: Vec3, b: Vec3, t: number): Vec3 {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
}

/** 按缓动类型换算插值进度 */
export function easeValue(t: number, ease?: DirectorEase) {
  return ease === 'hold' ? 0 : ease === 'smooth' ? t * t * (3 - 2 * t) : t
}

// ---------- 四元数：按 three 的 XYZ 欧拉角顺序 ----------

type Quat = [number, number, number, number] // x, y, z, w
const DEG = Math.PI / 180

/** 欧拉角（角度）转四元数 */
function quatFromEuler(degrees: Vec3): Quat {
  const [x, y, z] = degrees.map(value => value * DEG)
  const c1 = Math.cos(x / 2)
  const c2 = Math.cos(y / 2)
  const c3 = Math.cos(z / 2)
  const s1 = Math.sin(x / 2)
  const s2 = Math.sin(y / 2)
  const s3 = Math.sin(z / 2)
  return [
    s1 * c2 * c3 + c1 * s2 * s3,
    c1 * s2 * c3 - s1 * c2 * s3,
    c1 * c2 * s3 + s1 * s2 * c3,
    c1 * c2 * c3 - s1 * s2 * s3,
  ]
}

/** 四元数球面插值 */
function quatSlerp(a: Quat, b: Quat, t: number): Quat {
  let [bx, by, bz, bw] = b
  let cos = a[3] * bw + a[0] * bx + a[1] * by + a[2] * bz
  if (cos < 0) {
    bx = -bx
    by = -by
    bz = -bz
    bw = -bw
    cos = -cos
  }
  if (cos >= 1) {
    return a
  }
  const sqrSin = 1 - cos * cos
  if (sqrSin <= Number.EPSILON) {
    const s = 1 - t
    const q: Quat = [s * a[0] + t * bx, s * a[1] + t * by, s * a[2] + t * bz, s * a[3] + t * bw]
    const length = Math.hypot(q[0], q[1], q[2], q[3]) || 1
    return q.map(value => value / length) as Quat
  }
  const sin = Math.sqrt(sqrSin)
  const half = Math.atan2(sin, cos)
  const ratioA = Math.sin((1 - t) * half) / sin
  const ratioB = Math.sin(t * half) / sin
  return [a[0] * ratioA + bx * ratioB, a[1] * ratioA + by * ratioB, a[2] * ratioA + bz * ratioB, a[3] * ratioA + bw * ratioB]
}

/** 四元数转欧拉角 */
function eulerFromQuat([x, y, z, w]: Quat): Vec3 {
  const x2 = x + x
  const y2 = y + y
  const z2 = z + z
  const m11 = 1 - (y * y2 + z * z2)
  const m12 = x * y2 - w * z2
  const m13 = x * z2 + w * y2
  const m22 = 1 - (x * x2 + z * z2)
  const m23 = y * z2 - w * x2
  const m32 = y * z2 + w * x2
  const m33 = 1 - (x * x2 + y * y2)
  const ry = Math.asin(Math.max(-1, Math.min(1, m13)))
  const [rx, rz] = Math.abs(m13) < 0.9999999 ? [Math.atan2(-m23, m33), Math.atan2(-m12, m11)] : [Math.atan2(m32, m22), 0]
  return [rx / DEG, ry / DEG, rz / DEG]
}

/** 插值两个姿态的关节旋转 */
export function interpolatePose(a: DirectorPose = {}, b: DirectorPose = {}, t: number, quaternion = false): DirectorPose {
  const pose: DirectorPose = {}
  for (const joint of JOINTS) {
    if (a[joint] || b[joint]) {
      const start = a[joint] || [0, 0, 0]
      const end = b[joint] || [0, 0, 0]
      pose[joint] = !quaternion || t === 0 || t === 1
        ? vector(start, end, t)
        : eulerFromQuat(quatSlerp(quatFromEuler(start), quatFromEuler(end), t))
    }
  }
  if (a.height !== undefined || b.height !== undefined) {
    pose.height = lerp(a.height || 0, b.height || 0, t)
  }
  return pose
}

/** 对象在某一帧的状态：位置、朝向、动作、姿态 */
export function objectAt(object: DirectorObject, frame: number): ObjectKey {
  const [a, b, raw] = interval(object.keys, frame)
  const t = easeValue(raw, a.ease)
  const delta = ((b.yaw - a.yaw + 540) % 360) - 180
  let yaw = ((a.yaw + delta * t + 540) % 360) - 180
  if (object.autoFace) {
    let direction = [b.position[0] - a.position[0], b.position[2] - a.position[2]]
    if (Math.hypot(direction[0], direction[1]) < 0.001) {
      const index = object.keys.indexOf(a)
      const prev = object.keys
        .slice(0, index)
        .reverse()
        .find(k => Math.hypot(a.position[0] - k.position[0], a.position[2] - k.position[2]) > 0.001)
      if (prev) {
        direction = [a.position[0] - prev.position[0], a.position[2] - prev.position[2]]
      }
    }
    if (Math.hypot(direction[0], direction[1]) > 0.001) {
      yaw = (Math.atan2(direction[0], direction[1]) * 180) / Math.PI
    }
  }
  return {
    frame,
    position: vector(a.position, b.position, t),
    yaw,
    action: a.action,
    ...(a.pose || b.pose ? { pose: interpolatePose(a.pose, b.pose, t, object.quaternionPose) } : {}),
    ...(a.ease ? { ease: a.ease } : {}),
  }
}

/** 摄影机在某一帧的机位：跟随对象时按对象位置计算目标与机位 */
export function cameraAt(doc: DirectorDocument, frame: number): CameraKey {
  const [a, b, raw] = interval(doc.camera.keys, frame)
  const t = easeValue(raw, a.ease)
  const key: CameraKey = {
    frame,
    position: vector(a.position, b.position, t),
    target: vector(a.target, b.target, t),
    fov: lerp(a.fov, b.fov, t),
    roll: lerp(a.roll, b.roll, t),
    ...(a.ease ? { ease: a.ease } : {}),
  }
  const follow = doc.camera.follow
  const actor = follow && doc.objects.find(o => o.id === follow.objectId)
  if (follow && actor) {
    const position = objectAt(actor, frame).position
    key.target = [position[0], position[1] + follow.height, position[2]]
    if (follow.mode === 'follow') {
      key.position = position.map((v, i) => v + follow.offset[i]) as Vec3
    }
  }
  return key
}

/** 新增或替换同帧关键帧，并按帧排序 */
export function upsertKey<T extends { frame: number }>(keys: T[], key: T): T[] {
  return [...keys.filter(k => k.frame !== key.frame), cloneDirector(key)].sort((a, b) => a.frame - b.frame)
}

/** 修改时长：缩短时保留原结束帧的姿态与机位 */
export function resizeDirector(doc: DirectorDocument, duration: number): DirectorDocument {
  const next = cloneDirector(doc)
  const end = duration * doc.fps - 1
  if (duration < doc.duration) {
    next.objects.forEach((o, i) => {
      const pose = objectAt(doc.objects[i], end)
      o.keys = upsertKey(o.keys.filter(k => k.frame < end), pose)
      if (o.clips) {
        o.clips = o.clips
          .filter(c => c.start <= end)
          .map(c => ({
            ...c,
            end: Math.min(c.end, end + 1),
            blend: Math.min(c.blend, Math.floor((Math.min(c.end, end + 1) - c.start) / 2)),
          }))
      }
      if (o.fireFrame !== undefined && o.fireFrame > end) {
        delete o.fireFrame
      }
    })
    next.camera.keys = upsertKey(next.camera.keys.filter(k => k.frame < end), cameraAt(doc, end))
  }
  next.duration = duration
  if (next.markers) {
    next.markers = next.markers.filter(m => m.frame <= end)
  }
  return next
}

/** 校验导演工程：不通过时抛出错误 */
export function validateDirector(value: unknown): DirectorDocument {
  const doc = value as DirectorDocument
  const fail = (message: string): never => {
    throw new Error(message)
  }
  if (
    !doc
    || doc.schema !== 1
    || doc.fps !== 24
    || !Number.isInteger(doc.duration)
    || doc.duration < 2
    || doc.duration > directorMaxDuration
    || !['16:9', '9:16'].includes(doc.aspect)
    || !Array.isArray(doc.objects)
    || doc.objects.length > 80
    || !doc.camera
  ) {
    fail('工程格式无效（2–60 秒，24 fps）')
  }
  const vec = (v: unknown, scale = false) => Array.isArray(v) && v.length === 3 && v.every(n =>
    typeof n === 'number' && Number.isFinite(n) && (scale ? n >= 0.1 && n <= 20 : Math.abs(n) <= 100))
  const num = (v: unknown, max: number) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= max
  const ease = (v: unknown) => v === undefined || has(directorEases, v)
  const keys = (list: { frame: number }[]) => Array.isArray(list)
    && list.length > 0
    && list.length <= 1440
    && list[0]?.frame === 0
    && list.every((k, i) => Number.isInteger(k.frame) && k.frame >= 0 && k.frame < totalFrames(doc) && (!i || k.frame > list[i - 1].frame))
  const ids: Record<string, true> = Object.create(null) // 编号允许下划线，不能继承原型上的属性
  for (const o of doc.objects) {
    if (
      !o
      || typeof o.id !== 'string'
      || !/^[\w-]{1,100}$/.test(o.id)
      || ids[o.id]
      || !has(directorKinds, o.kind)
      || typeof o.name !== 'string'
      || !o.name.trim()
      || o.name.length > 100
      || !/^#[\da-f]{6}$/i.test(o.color)
      || !vec(o.scale, true)
      || typeof o.visible !== 'boolean'
      || typeof o.locked !== 'boolean'
      || !keys(o.keys)
    ) {
      fail('场景对象或关键帧无效')
    }
    ids[o.id] = true
    if (o.fireFrame !== undefined && (o.kind !== 'cannon' || !Number.isInteger(o.fireFrame) || o.fireFrame < 0 || o.fireFrame >= totalFrames(doc))) {
      fail('开炮时刻必须在大炮的时间轴范围内')
    }
    if (o.autoFace !== undefined && typeof o.autoFace !== 'boolean') {
      fail('朝向选项无效')
    }
    if ([o.grounded, o.quaternionPose].some(v => v !== undefined && typeof v !== 'boolean') || (o.kind !== 'actor' && (o.grounded || o.quaternionPose))) {
      fail('人物姿态选项无效')
    }
    if (o.keys.some(k => !vec(k.position) || !num(k.yaw, 360) || !has(directorActions, k.action) || !ease(k.ease))) {
      fail('对象动作或坐标无效')
    }
    for (const k of o.keys) {
      if (k.pose === undefined) {
        continue
      }
      if (!k.pose || typeof k.pose !== 'object' || Array.isArray(k.pose) || Object.keys(k.pose).some(j => j !== 'height' && !has(directorJoints, j))) {
        fail('关节姿态无效')
      }
      for (const j of JOINTS) {
        const rotation = k.pose[j]
        if (rotation !== undefined && (!Array.isArray(rotation) || rotation.length !== 3 || !rotation.every(n => num(n, 180)))) {
          fail('关节角度必须在 -180 至 180 度之间')
        }
      }
      if (k.pose.height !== undefined && (!num(k.pose.height, 1) || k.pose.height < -0.9)) {
        fail('身体高度偏移无效')
      }
    }
    if (o.clips !== undefined) {
      if (o.kind !== 'actor' || !Array.isArray(o.clips) || o.clips.length > 100) {
        fail('动作片段无效')
      }
      const clips: Record<string, true> = Object.create(null)
      o.clips.forEach((c, i) => {
        if (
          !c
          || typeof c.id !== 'string'
          || !/^[\w-]{1,100}$/.test(c.id)
          || clips[c.id]
          || !has(directorActions, c.action)
          || !Number.isInteger(c.start)
          || !Number.isInteger(c.end)
          || c.start < 0
          || c.end > totalFrames(doc)
          || c.end <= c.start
          || (i > 0 && c.start < o.clips![i - 1].end)
          || !num(c.speed, 3)
          || c.speed < 0.25
          || !num(c.strength, 1.5)
          || c.strength < 0
          || !Number.isInteger(c.blend)
          || c.blend < 0
          || c.blend > Math.floor((c.end - c.start) / 2)
        ) {
          fail('动作片段不能重叠；速度 0.25–3，幅度 0–1.5，过渡不超过片段一半')
        }
        clips[c.id] = true
      })
    }
  }
  for (const o of doc.objects) {
    if (o.lookAtId !== undefined && (typeof o.lookAtId !== 'string' || !ids[o.lookAtId] || o.lookAtId === o.id)) {
      fail('注视对象无效')
    }
  }
  for (const o of doc.objects) {
    if (o.targetId !== undefined && (o.kind !== 'cannon' || !doc.objects.some(t => t.id === o.targetId && t.kind === 'castle'))) {
      fail('大炮命中目标必须是当前场景的城门城墙')
    }
  }
  if (
    !keys(doc.camera.keys)
    || doc.camera.keys.some(k =>
      !vec(k.position)
      || !vec(k.target)
      || !num(k.roll, 180)
      || !num(k.fov, 100)
      || k.fov < 15
      || !ease(k.ease)
      || k.position.every((n, i) => Math.abs(n - k.target[i]) < 0.001))
  ) {
    fail('机位参数无效（视角 15–100 度，机位与目标不能重合）')
  }
  if (
    doc.markers !== undefined
    && (!Array.isArray(doc.markers)
      || doc.markers.length > 100
      || doc.markers.some(m => !m || !Number.isInteger(m.frame) || m.frame < 0 || m.frame >= totalFrames(doc)
        || typeof m.label !== 'string' || !m.label.trim() || m.label.length > 60))
  ) {
    fail('动作标记无效')
  }
  const follow = doc.camera.follow
  if (
    follow !== undefined
    && (!follow
      || !ids[follow.objectId]
      || !['aim', 'follow'].includes(follow.mode)
      || !vec(follow.offset)
      || !num(follow.height, 3)
      || follow.height < 0
      || (follow.mode === 'follow' && Math.hypot(follow.offset[0], follow.offset[1] - follow.height, follow.offset[2]) < 0.01))
  ) {
    fail('摄影机跟随参数无效')
  }
  if (JSON.stringify(doc).length > 1024 * 1024) {
    fail('工程不能超过 1MB')
  }
  return cloneDirector(doc)
}

/** 移动关键帧：不覆盖其它关键帧；第 0 帧只能复制 */
export function moveDirectorKey<T extends { frame: number }>(keys: T[], from: number, to: number, end: number, copy = false): T[] {
  if (!Number.isInteger(to) || to < 0 || to > end) {
    throw new Error('关键帧时间超出片段')
  }
  const key = keys.find(k => k.frame === from)
  if (!key) {
    throw new Error('请先选择已记录的关键帧')
  }
  if (from === to) {
    return keys
  }
  if (keys.some(k => k.frame === to)) {
    throw new Error('目标时刻已有关键帧，请选择其他时刻')
  }
  if (!copy && from === 0) {
    throw new Error('第 0 帧不能移动，可复制到其他时刻')
  }
  return upsertKey(copy ? keys : keys.filter(k => k.frame !== from), { ...cloneDirector(key), frame: to })
}

// ========== 白模动作：动作片段、姿态镜像 ==========

/** 从当前帧开始的空闲区间创建动作片段；结束帧不含 */
export function newActionClip(object: DirectorObject, frame: number, last: number, action: DirectorAction): ActionClip {
  if (object.clips?.some(c => frame >= c.start && frame < c.end)) {
    throw new Error('当前时刻已有动作片段，先移到空白时段或编辑该片段')
  }
  const next = object.clips?.find(c => c.start > frame)?.start ?? last + 1
  const end = Math.min(frame + 48, next, last + 1)
  if (end - frame < 2) {
    throw new Error('片段末尾空间不足，请移到更早的时刻')
  }
  return {
    id: newUuid(),
    action,
    start: frame,
    end,
    speed: 1,
    strength: 1,
    blend: Math.min(6, Math.floor((end - frame) / 2)),
  }
}

/** 左右镜像姿态 */
export function mirrorDirectorPose(pose: DirectorPose): DirectorPose {
  const next: DirectorPose = { height: pose.height }
  for (const joint of JOINTS) {
    const source = joint.startsWith('left')
      ? joint.replace('left', 'right') as DirectorJoint
      : joint.startsWith('right') ? joint.replace('right', 'left') as DirectorJoint : joint
    const rotation = pose[source]
    if (rotation) {
      next[joint] = [rotation[0], -rotation[1], -rotation[2]]
    }
  }
  return next
}

// ========== 示例工程：只在用户明确载入时使用 ==========

/** 走位示例 */
export function sampleDirector(): DirectorDocument {
  const doc = emptyDirector()
  const actor = newDirectorObject('actor')
  const other = newDirectorObject('actor', 1)
  const door = newDirectorObject('door')
  const box = newDirectorObject('box')
  actor.name = '来客'
  actor.color = '#e2eaf4'
  actor.keys = [
    { frame: 0, position: [-3, 0, 0], yaw: 90, action: 'walk' },
    { frame: 96, position: [0, 0, 0], yaw: 90, action: 'wave' },
    { frame: 191, position: [0, 0, 0], yaw: 90, action: 'idle' },
  ]
  other.name = '等候者'
  other.color = '#8bafdf'
  other.keys[0].position = [1.4, 0, 0]
  other.keys[0].yaw = -90
  door.name = '入口门框'
  door.keys[0].position = [-2, 0, 0]
  door.keys[0].yaw = 90
  box.name = '座椅'
  box.scale = [1.2, 0.45, 0.8]
  box.keys[0].position = [1.4, 0, -1]
  doc.objects = [actor, other, door, box]
  doc.camera.keys = [
    { frame: 0, position: [-0.5, 3, 7], target: [-0.5, 1, 0], fov: 45, roll: 0 },
    { frame: 191, position: [3, 2, 4.5], target: [0.6, 1.3, 0], fov: 38, roll: 0 },
  ]
  return doc
}

/** 表演示例：十二秒 */
export function performanceDirector(): DirectorDocument {
  const doc = emptyDirector()
  doc.duration = 12
  const guest = newDirectorObject('actor')
  const host = newDirectorObject('actor', 1)
  const table = newDirectorObject('box')
  const door = newDirectorObject('door')
  const clip = (action: DirectorAction, start: number, end: number, speed: number, strength: number, blend: number): ActionClip =>
    ({ id: newUuid(), action, start, end, speed, strength, blend })
  guest.name = '来客 · 走近伸手'
  guest.color = '#e6ebf1'
  guest.autoFace = true
  guest.lookAtId = host.id
  guest.keys = [
    { frame: 0, position: [-3.2, 0, 0], yaw: 90, action: 'idle' },
    { frame: 72, position: [-0.75, 0, 0], yaw: 90, action: 'idle', ease: 'smooth' },
    { frame: 120, position: [-0.75, 0, 0], yaw: 90, action: 'idle', pose: { head: [0, 10, 0], rightElbow: [-15, 0, 0] }, ease: 'smooth' },
    { frame: 168, position: [-0.75, 0, 0], yaw: 90, action: 'idle', pose: { head: [0, 0, 0], rightElbow: [-30, 0, 0], torso: [8, 0, 0] }, ease: 'smooth' },
    { frame: 216, position: [-0.75, 0, 0], yaw: 90, action: 'idle', pose: {}, ease: 'smooth' },
    { frame: 287, position: [-0.75, 0, 0], yaw: 90, action: 'idle' },
  ]
  guest.clips = [
    clip('walk', 0, 72, 1, 0.8, 6),
    clip('wave', 72, 120, 0.8, 0.85, 8),
    clip('reach', 120, 216, 1, 1, 12),
    clip('nod', 216, 264, 0.8, 0.7, 8),
  ]
  host.name = '等候者 · 回应'
  host.color = '#8daed3'
  host.lookAtId = guest.id
  host.keys = [
    { frame: 0, position: [1, 0, 0], yaw: -90, action: 'idle' },
    { frame: 144, position: [1, 0, 0], yaw: -90, action: 'idle', pose: { leftElbow: [-20, 0, 0] }, ease: 'smooth' },
    { frame: 216, position: [1, 0, 0], yaw: -90, action: 'idle', pose: {}, ease: 'smooth' },
  ]
  host.clips = [
    clip('nod', 84, 120, 0.7, 0.6, 6),
    clip('reach', 144, 216, 1, 0.8, 12),
    clip('talk', 216, 288, 0.7, 0.8, 10),
  ]
  table.name = '矮台 · 空间参考'
  table.scale = [0.65, 0.7, 0.75]
  table.keys[0].position = [0.15, 0, -0.7]
  door.name = '入场门框'
  door.keys[0].position = [-2.6, 0, 0]
  door.keys[0].yaw = 90
  doc.objects = [guest, host, table, door]
  doc.camera.keys = [
    { frame: 0, position: [-0.7, 2.5, 6.5], target: [-0.7, 1.15, 0], fov: 46, roll: 0, ease: 'smooth' },
    { frame: 120, position: [1.6, 2, 4.8], target: [0.1, 1.2, 0], fov: 42, roll: 0, ease: 'smooth' },
    { frame: 216, position: [2.8, 1.8, 3.8], target: [0.1, 1.25, 0], fov: 38, roll: 0, ease: 'smooth' },
    { frame: 287, position: [2.8, 1.8, 3.8], target: [0.1, 1.25, 0], fov: 38, roll: 0 },
  ]
  return doc
}

/** 攻城示例：攻方向城门开炮，守方伏身避险 */
export function battleDirector(): DirectorDocument {
  const doc = emptyDirector()
  doc.duration = 12
  const castle = newDirectorObject('castle')
  castle.id = 'gate'
  castle.name = '城池 · 受击城门'
  castle.color = '#b4c0ca'
  castle.locked = true
  const cannon = newDirectorObject('cannon')
  cannon.id = 'cannon'
  cannon.name = '土匪攻城炮 · 7秒发射'
  cannon.color = '#526577'
  cannon.fireFrame = 168
  cannon.targetId = castle.id
  const key = (frame: number, position: Vec3, yaw = 0): ObjectKey => ({ frame, position, yaw, action: 'idle', ease: 'smooth' })
  cannon.keys = [key(0, [0, 0, 9.4], 180), key(168, [0, 0, 9.4], 180), key(173, [0, 0, 9.75], 180), key(192, [0, 0, 9.4], 180)]
  const clip = (action: DirectorAction, start: number, end: number, strength = 0.8): ActionClip =>
    ({ id: newUuid(), action, start, end, speed: 1, strength, blend: 6 })
  const gunner = newDirectorObject('actor')
  gunner.id = 'gunner'
  gunner.name = '土匪 · 炮手'
  gunner.color = '#b49878'
  gunner.grounded = true
  gunner.keys = [
    key(0, [1.25, 0, 9.15], -90),
    { ...key(120, [1.25, 0, 9.15], -90), pose: { torso: [12, 0, 0] } },
    key(166, [1.25, 0, 9.15], -90),
    key(180, [1.7, 0, 9.5], -90),
    key(216, [1.7, 0, 9.5], 180),
    key(280, [2.1, 0, 6.5], 180),
    key(287, [2.1, 0, 6.5], 180),
  ]
  gunner.clips = [clip('reach', 48, 166, 0.8), clip('crouch', 168, 198, 0.4), clip('run', 216, 280, 0.65)]
  const leader = newDirectorObject('actor')
  leader.id = 'leader'
  leader.name = '土匪 · 指挥推进'
  leader.color = '#927a63'
  leader.grounded = true
  leader.keys = [
    key(0, [-1.7, 0, 9.1], 180),
    key(168, [-1.7, 0, 9.1], 180),
    key(192, [-2, 0, 9.3], 180),
    key(216, [-2, 0, 9.3], 180),
    key(280, [-2.2, 0, 6.3], 180),
    key(287, [-2.2, 0, 6.3], 180),
  ]
  leader.clips = [clip('point', 24, 144, 0.7), clip('crouch', 168, 198, 0.35), clip('run', 216, 280, 0.65)]
  const defender = (id: string, name: string, x: number, color: string) => {
    const actor = newDirectorObject('actor')
    actor.id = id
    actor.name = name
    actor.color = color
    actor.keys = [key(0, [x, 3.85, 0]), key(168, [x, 3.85, 0]), key(287, [x, 3.85, 0])]
    actor.clips = [clip('point', 24, 144, 0.55), clip('crouch', 177, 234, 0.95)]
    return actor
  }
  doc.objects = [
    castle,
    cannon,
    gunner,
    leader,
    defender('guard-left', '官军 · 左城墙守卫', -3.1, '#789dc1'),
    defender('guard-right', '官军 · 右城墙守卫', 3.1, '#4f759d'),
  ]
  doc.camera.keys = [
    { frame: 0, position: [12, 7, 16], target: [0, 2.9, 4.1], fov: 48, roll: 0, ease: 'smooth' },
    { frame: 144, position: [10, 6, 14.3], target: [0, 3, 3.6], fov: 48, roll: 0, ease: 'smooth' },
    { frame: 216, position: [10, 6, 14.3], target: [0, 3, 3.6], fov: 48, roll: 0, ease: 'smooth' },
    { frame: 287, position: [10.5, 6.5, 14.8], target: [0, 2.7, 3.2], fov: 48, roll: 0 },
  ]
  doc.markers = [
    { frame: 0, label: '土匪架炮 · 官军守城' },
    { frame: 72, label: '炮手准备' },
    { frame: 168, label: '向城门开炮' },
    { frame: 180, label: '命中城门 · 碎砖崩落' },
    { frame: 198, label: '官军伏身避险' },
    { frame: 216, label: '破口留下 · 土匪推进' },
  ]
  return validateDirector(doc)
}

// ========== 移动端俯视图：对象在地面的占地尺寸（米），取自 PC 端白模的几何 ==========

const FOOTPRINTS: Record<DirectorKind, [number, number]> = {
  actor: [0.5, 0.4],
  box: [1, 1],
  wall: [1, 1],
  door: [1.75, 0.25],
  castle: [12, 1.2],
  cannon: [1.2, 2.2],
}

/** 对象在地面的占地：宽（X）、深（Z），已乘缩放 */
export function getDirectorFootprint(object: DirectorObject): [number, number] {
  const [width, depth] = FOOTPRINTS[object.kind]
  return [width * object.scale[0], depth * object.scale[2]]
}
