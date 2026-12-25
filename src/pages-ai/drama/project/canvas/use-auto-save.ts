/**
 * AI 短剧画布、3D 导演工程：可选的自动保存
 *
 * 1. 默认关闭，勾选「自动保存」后开启，偏好记在本地存储；手动保存按钮始终保留
 * 2. 编辑停顿后保存：沿用调用方的保存方法（修订号校验、以提交时的文档为保存基线）
 * 3. 同一时间只发起一次保存；暂时不能保存（加载、保存中）时，等能保存时再排队
 * 4. 保存失败（包括修订号冲突）时暂停，保留未保存的状态，由用户检查后手动保存；手动保存成功后恢复
 * 5. 离开前由调用方 flush：立即保存，保存成功后再离开
 */
import type { Ref } from 'vue'

import { onBeforeUnmount, ref, watch } from 'vue'

export interface DramaAutoSaveOptions {
  storageKey: string // 偏好的本地存储键
  snapshot: () => string // 文档的序列化结果：变化即视为编辑
  dirty: Ref<boolean> // 是否有未保存的修改
  saving: Ref<boolean> // 是否有保存进行中（包括手动保存）
  ready: () => boolean // 当前能否保存
  save: () => Promise<boolean> // 保存：成功返回 true
  delay?: number // 编辑停顿多久后保存（毫秒）
}

/** 等待保存结束 */
async function waitIdle(saving: Ref<boolean>) {
  while (saving.value) {
    await new Promise(resolve => setTimeout(resolve, 100))
  }
}

/** 短剧自动保存 */
export function useDramaAutoSave(options: DramaAutoSaveOptions) {
  const delay = options.delay ?? 1200
  const stored = uni.getStorageSync(options.storageKey)
  const enabled = ref(stored === true) // 是否开启自动保存，默认关闭
  const paused = ref(false) // 自动保存失败后暂停，手动保存成功或重新勾选后恢复
  const running = ref(false) // 自动保存进行中
  const waiting = ref(false) // 到点时不能保存，等能保存时再排队
  let timer: ReturnType<typeof setTimeout> | undefined
  let baseline: string | undefined // 刚加载的文档：与它相同时不保存

  function cancel() {
    waiting.value = false
    if (timer) {
      clearTimeout(timer)
      timer = undefined
    }
  }

  /** 编辑停顿后保存：已有排队的，按最后一次编辑重新计时 */
  function schedule() {
    cancel()
    if (enabled.value && !paused.value) {
      timer = setTimeout(run, delay)
    }
  }

  async function run() {
    timer = undefined
    if (!enabled.value || paused.value || !options.dirty.value) {
      return
    }
    if (running.value || !options.ready()) {
      waiting.value = true
      return
    }
    running.value = true
    try {
      if (!(await options.save())) {
        paused.value = true
        return
      }
    } finally {
      running.value = false
    }
    // 保存期间又有编辑：重新排队
    if (options.dirty.value) {
      schedule()
    }
  }

  /** 能保存时，补上等待中的保存 */
  watch(() => !running.value && options.ready(), (value) => {
    if (value && waiting.value) {
      schedule()
    }
  })

  /** 文档变化后排队保存：与刚加载的文档相同时不保存 */
  watch(options.snapshot, (value) => {
    if (value === baseline) {
      return
    }
    baseline = undefined
    schedule()
  })

  /** 勾选、取消勾选：记住偏好；勾选时恢复暂停并排队，取消时放弃排队 */
  watch(enabled, (value) => {
    uni.setStorageSync(options.storageKey, value)
    paused.value = false
    if (value && options.dirty.value) {
      schedule()
    } else if (!value) {
      cancel()
    }
  })

  /** 加载（包括重新加载）文档后调用：以它为基线，放弃排队中的保存，恢复暂停 */
  function reset() {
    baseline = options.snapshot()
    paused.value = false
    cancel()
  }

  /** 手动保存成功后调用：恢复自动保存 */
  function resume() {
    paused.value = false
    if (options.dirty.value) {
      schedule()
    }
  }

  /** 离开前立即保存：只在开启且未暂停时保存；返回是否已没有未保存的修改 */
  async function flush() {
    cancel()
    if (!enabled.value || paused.value) {
      return !options.dirty.value
    }
    await waitIdle(options.saving)
    if (options.dirty.value && !(await options.save())) {
      paused.value = true
    }
    return !options.dirty.value
  }

  onBeforeUnmount(cancel)

  return {
    enabled,
    paused,
    running,
    cancel,
    reset,
    resume,
    flush,
  }
}
