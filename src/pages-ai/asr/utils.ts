/**
 * AI 语音识别的音频处理：统一提交 16 kHz 单声道 16 位 PCM WAV
 *
 * H5：录音、选择的音频都在浏览器解码，重采样后编码为 WAV
 * 微信小程序：RecorderManager 直接录制 16 kHz 单声道 WAV；没有浏览器解码能力，不支持选择任意音频转码
 */

export const ASR_SAMPLE_RATE = 16000 // 采样率

export const ASR_PLATFORM_MAX_SECONDS: Record<string, number> = { // 各平台的最长音频时长（秒）：阿里云受 Base64 后 10 MB 限制，取 180 秒
  DEEPSEEK: 120,
  ALIBABA: 180,
  TENCENT: 60,
  BAIDU: 60,
}

/** 获得平台的最长音频时长（秒），未知平台按 60 秒 */
export function getAsrMaxSeconds(platform?: string): number {
  return (platform && ASR_PLATFORM_MAX_SECONDS[platform]) || 60
}

/** 识别耗时：毫秒转秒 */
export function formatAsrDuration(duration?: number | null) {
  if (duration === undefined || duration === null) {
    return '-'
  }
  return `${(duration / 1000).toFixed(1)} 秒`
}

// #ifdef H5
export interface WavRecorder {
  stop: () => Promise<Blob> // 停止录音，返回 WAV
  cancel: () => void // 放弃录音
}

/**
 * H5 开始录音：需要麦克风权限
 *
 * @param maxSeconds 最长时长（秒），由调用方到时自动停止；超出的部分会被截断
 */
export async function startWavRecorder(maxSeconds: number): Promise<WavRecorder> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const recorder = new MediaRecorder(stream)
  const chunks: Blob[] = []
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data)
    }
  }
  recorder.start()
  const release = () => stream.getTracks().forEach(track => track.stop())
  return {
    stop: () => new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        release()
        convertToWav(new Blob(chunks, { type: recorder.mimeType }), maxSeconds, true).then(resolve, reject)
      }
      recorder.stop()
    }),
    cancel: () => {
      recorder.onstop = null
      if (recorder.state !== 'inactive') {
        recorder.stop()
      }
      release()
    },
  }
}

/**
 * H5 解码音频，重采样为 16 kHz 单声道，再编码为 WAV
 *
 * @param blob 浏览器能解码的音频，例如录音、mp3、wav、m4a
 * @param maxSeconds 最长时长（秒）
 * @param truncate 超出时是否截断：录音截断；选择的文件直接报错，避免识别结果不完整
 */
export async function convertToWav(blob: Blob, maxSeconds: number, truncate = false): Promise<Blob> {
  const context = new AudioContext()
  try {
    let decoded: AudioBuffer
    try {
      decoded = await context.decodeAudioData(await blob.arrayBuffer())
    } catch {
      throw new Error('音频无法解析，请上传 mp3、wav、m4a 等常见格式')
    }
    if (!truncate && decoded.duration > maxSeconds) {
      const seconds = Math.ceil(decoded.duration)
      throw new Error(`音频时长 ${seconds} 秒，超过当前模型的 ${maxSeconds} 秒上限`)
    }
    const length = Math.min(Math.max(1, Math.ceil(decoded.duration * ASR_SAMPLE_RATE)), maxSeconds * ASR_SAMPLE_RATE)
    const offline = new OfflineAudioContext(1, length, ASR_SAMPLE_RATE)
    const source = offline.createBufferSource()
    source.buffer = decoded
    source.connect(offline.destination)
    source.start()
    const rendered = await offline.startRendering()
    return encodeWav(rendered.getChannelData(0))
  } finally {
    context.close()
  }
}

/** 编码为 16 位 PCM WAV：44 字节文件头 + 采样数据（小端） */
function encodeWav(samples: Float32Array): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const writeString = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) {
      view.setUint8(offset + i, value.charCodeAt(i))
    }
  }
  writeString(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true) // fmt 块大小
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // 单声道
  view.setUint32(24, ASR_SAMPLE_RATE, true)
  view.setUint32(28, ASR_SAMPLE_RATE * 2, true) // 每秒字节数
  view.setUint16(32, 2, true) // 每个采样的字节数
  view.setUint16(34, 16, true) // 位深
  writeString(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true)
  }
  return new Blob([buffer], { type: 'audio/wav' })
}
// #endif
