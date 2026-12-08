<script lang="ts" setup>
import type { AnnouncementStatus, AnnouncementView } from '@/api/property/announcement'
import dayjs from 'dayjs'
import { reactive, ref } from 'vue'
import { uploadFile } from '@/api/infra/file'
import {
  ANNOUNCEMENT_STATUS_NAMES,
  createAnnouncement,
  getAnnouncements,
  publishAnnouncement,
  updateAnnouncement,
} from '@/api/property/announcement'
import { propertyCommandKey } from '@/api/property/common'
import { toLoginPage } from '@/utils/toLoginPage'
import StaffTabbar from '../components/staff-tabbar.vue'
import { usePropertyContext } from '../composables/usePropertyContext'

defineOptions({ name: 'PropertyStaffAnnouncement' })

definePage({
  excludeLoginPath: true,
  style: {
    navigationBarTitleText: '公告发布',
    navigationBarBackgroundColor: '#FFFFFF',
    navigationBarTextStyle: 'black',
    backgroundColor: '#F5F7FA',
  },
})

const {
  tokenStore,
  ctxLoading,
  ctxError,
  employeeName,
  projects,
  projectId,
  activeProject,
  loadContext,
  pickProject,
} = usePropertyContext()

const mode = ref<'edit' | 'list'>('list')
const statusFilter = ref<'' | AnnouncementStatus>('')
const keyword = ref('')
const loading = ref(false)
const loadingMore = ref(false)
const listError = ref('')
const items = ref<AnnouncementView[]>([])
const pageNo = ref(1)
const total = ref(0)
const togglingId = ref('')

const editing = reactive({
  id: '',
  version: 1,
  status: 'DRAFT' as string,
  title: '',
  content: '',
  expireDate: '',
  images: [] as string[],
})
const uploadingImg = ref(false)
const saving = ref(false)

async function loadList(append = false) {
  if (!projectId.value)
    return
  if (append) {
    if (loadingMore.value || items.value.length >= total.value)
      return
    loadingMore.value = true
  } else {
    loading.value = true
    pageNo.value = 1
  }
  listError.value = ''
  try {
    const nextPage = append ? pageNo.value + 1 : 1
    const res = await getAnnouncements(projectId.value, {
      pageNo: nextPage,
      pageSize: 20,
      status: statusFilter.value || undefined,
      keyword: keyword.value.trim() || undefined,
    })
    const list = res.list || []
    items.value = append ? [...items.value, ...list] : list
    total.value = res.total ?? items.value.length
    pageNo.value = nextPage
  } catch (err: any) {
    listError.value = err?.msg || err?.message || '加载公告列表失败'
    if (!append)
      items.value = []
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

async function initAndLoad() {
  const ctx = await loadContext()
  if (ctx && projectId.value) {
    await loadList()
  }
}

onShow(() => {
  void initAndLoad()
})

function onPickProject() {
  pickProject(() => {
    mode.value = 'list'
    void loadList()
  })
}

function openCreate() {
  editing.id = ''
  editing.version = 1
  editing.status = 'DRAFT'
  editing.title = ''
  editing.content = ''
  editing.expireDate = ''
  editing.images = []
  mode.value = 'edit'
}

function openEdit(item: AnnouncementView) {
  editing.id = item.id
  editing.version = item.version
  editing.status = item.status
  editing.title = item.title
  editing.content = item.content
  editing.expireDate = item.expireAt ? dayjs(item.expireAt).format('YYYY-MM-DD') : ''
  editing.images = [...(item.images ?? [])]
  mode.value = 'edit'
}

function onExpireDateChange(e: any) {
  editing.expireDate = e?.detail?.value || ''
}

function chooseImages() {
  if (uploadingImg.value)
    return
  uni.chooseImage({
    count: Math.max(1, 9 - editing.images.length),
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      uploadingImg.value = true
      try {
        for (const path of res.tempFilePaths) {
          const url = await uploadFile(path, 'announcement')
          editing.images.push(url)
        }
        uni.showToast({ title: '图片已上传', icon: 'success' })
      } catch (err: any) {
        uni.showToast({ title: err?.message || '上传失败', icon: 'none' })
      } finally {
        uploadingImg.value = false
      }
    },
  })
}

function removeImage(idx: number) {
  editing.images.splice(idx, 1)
}

function buildExpireAt(): string | undefined {
  if (!editing.expireDate)
    return undefined
  return `${editing.expireDate}T23:59:59+08:00`
}

async function saveAnnouncement(andPublish: boolean) {
  if (saving.value)
    return
  if (!editing.title.trim()) {
    uni.showToast({ title: '请填写公告标题', icon: 'none' })
    return
  }
  if (!editing.content.trim()) {
    uni.showToast({ title: '请填写公告正文', icon: 'none' })
    return
  }

  saving.value = true
  try {
    let saved: AnnouncementView
    const payload = {
      title: editing.title.trim(),
      content: editing.content.trim(),
      expireAt: buildExpireAt(),
      images: editing.images,
    }
    if (editing.id) {
      saved = await updateAnnouncement(
        projectId.value,
        editing.id,
        { ...payload, expectedVersion: editing.version },
        propertyCommandKey(),
      )
    } else {
      saved = await createAnnouncement(projectId.value, payload, propertyCommandKey())
    }

    if (andPublish && saved.status !== 'PUBLISHED') {
      saved = await publishAnnouncement(
        projectId.value,
        saved.id,
        { action: 'PUBLISH', expectedVersion: saved.version },
        propertyCommandKey(),
      )
      uni.showToast({ title: '公告已发布', icon: 'success' })
    } else {
      uni.showToast({ title: editing.id ? '公告已更新' : '草稿已保存', icon: 'success' })
    }

    mode.value = 'list'
    await loadList()
  } catch {
    /* 拦截器已提示 */
  } finally {
    saving.value = false
  }
}

async function toggleStop(item: AnnouncementView) {
  if (togglingId.value)
    return
  togglingId.value = item.id
  const action = item.status === 'PUBLISHED' ? 'STOP' : 'PUBLISH'
  try {
    await publishAnnouncement(
      projectId.value,
      item.id,
      { action, expectedVersion: item.version },
      propertyCommandKey(),
    )
    uni.showToast({ title: action === 'PUBLISH' ? '已发布' : '已停用展示', icon: 'success' })
    await loadList()
  } catch {
    /* 拦截器已提示 */
  } finally {
    togglingId.value = ''
  }
}

function statusPill(status: string) {
  if (status === 'PUBLISHED')
    return 'cobalt'
  if (status === 'STOPPED')
    return 'amber'
  return 'gray'
}

function formatTime(val?: null | string) {
  return val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '—'
}
</script>

<template>
  <view class="prop-page">
    <view class="content" :class="{ 'with-footer': mode === 'edit' }">
      <view v-if="ctxError" class="prop-state-card">
        <view class="state-title">
          {{ ctxError }}
        </view>
        <view v-if="!tokenStore.hasLogin" class="prop-btn primary state-btn" @click="toLoginPage()">
          前往登录
        </view>
        <view v-else class="prop-btn primary state-btn" @click="initAndLoad()">
          重新加载
        </view>
      </view>

      <view v-else-if="ctxLoading && !activeProject" class="prop-state-card">
        <text>正在加载公告管理上下文...</text>
      </view>

      <template v-else>
        <view class="prop-topbar">
          <view class="project-chip" @click="onPickProject">
            <text class="project-chip-text">{{ activeProject?.name || '选择项目' }}</text>
            <view v-if="projects.length > 1" class="i-lucide-chevron-down ic-25" />
          </view>
          <view v-if="mode === 'list'" class="prop-btn primary new-btn" @click="openCreate">
            + 新建公告
          </view>
          <view v-else class="text-action" @click="mode = 'list'">
            返回列表
          </view>
        </view>

        <!-- 公告列表模式 -->
        <template v-if="mode === 'list'">
          <view class="prop-search">
            <view class="i-lucide-search ic-31" />
            <input
              v-model="keyword"
              class="search-input"
              placeholder="搜索公告标题或正文"
              confirm-type="search"
              @confirm="loadList()"
            >
            <view class="search-action" @click="loadList()">
              搜索
            </view>
          </view>

          <view class="prop-filter-bar">
            <view
              v-for="tab in [
                { key: '', label: '全部' },
                { key: 'DRAFT', label: '草稿' },
                { key: 'PUBLISHED', label: '已发布' },
                { key: 'STOPPED', label: '已停用' },
              ]"
              :key="tab.key"
              class="prop-filter-pill"
              :class="{ active: statusFilter === tab.key }"
              @click="statusFilter = tab.key as any; loadList()"
            >
              {{ tab.label }}
            </view>
          </view>

          <view v-if="listError" class="prop-state-card">
            <view class="state-title">
              {{ listError }}
            </view>
            <view class="prop-btn primary state-btn" @click="loadList()">
              重新加载
            </view>
          </view>

          <view v-else-if="loading && items.length === 0" class="prop-state-card">
            <text>正在加载公告列表...</text>
          </view>

          <view v-else-if="items.length === 0" class="prop-state-card">
            <view class="state-title">
              当前项目暂无公告
            </view>
            <view class="state-desc">
              点击右上角「新建公告」创建并发布项目通知
            </view>
          </view>

          <view v-else class="ann-list">
            <view v-for="item in items" :key="item.id" class="prop-card ann-card" @click="openEdit(item)">
              <view class="prop-row prop-between">
                <text class="eyebrow">{{ item.createdByName || '物业团队' }} · {{ formatTime(item.publishAt || item.createdAt) }}</text>
                <text class="pill" :class="statusPill(item.status)">
                  {{ ANNOUNCEMENT_STATUS_NAMES[item.status] || item.status }}
                </text>
              </view>
              <view class="ann-title">
                {{ item.title }}
              </view>
              <view class="ann-preview">
                {{ item.content }}
              </view>
              <view class="ann-footer" @click.stop>
                <text class="muted">
                  {{ item.expireAt ? `截止 ${dayjs(item.expireAt).format('YYYY-MM-DD')}` : '长期有效' }}
                </text>
                <view class="ann-actions">
                  <view class="prop-btn secondary mini-btn" @click="openEdit(item)">
                    编辑
                  </view>
                  <view
                    v-if="item.status === 'DRAFT' || item.status === 'STOPPED'"
                    class="prop-btn primary mini-btn"
                    @click="toggleStop(item)"
                  >
                    发布
                  </view>
                  <view
                    v-else-if="item.status === 'PUBLISHED'"
                    class="prop-btn danger mini-btn"
                    @click="toggleStop(item)"
                  >
                    停用
                  </view>
                </view>
              </view>
            </view>
            <view v-if="items.length < total" class="prop-btn secondary" @click="loadList(true)">
              {{ loadingMore ? '加载中...' : `加载更多 (${items.length}/${total})` }}
            </view>
          </view>
        </template>

        <!-- 公告编辑模式 -->
        <template v-else>
          <view class="prop-card edit-card">
            <view class="prop-row prop-between">
              <view class="eyebrow">
                {{ activeProject?.name }} · {{ employeeName || '员工' }}
              </view>
              <view class="pill" :class="statusPill(editing.status)">
                {{ ANNOUNCEMENT_STATUS_NAMES[editing.status] || editing.status }}
              </view>
            </view>

            <view class="prop-field">
              <view class="label">
                公告标题 <text class="required">*</text>
              </view>
              <input v-model="editing.title" class="field-input" placeholder="请输入公告标题">
            </view>

            <view class="prop-field">
              <view class="label">
                公告正文 <text class="required">*</text>
              </view>
              <textarea
                v-model="editing.content"
                class="field-textarea notice-copy"
                placeholder="请输入面向项目住户的公告正文内容"
              />
            </view>

            <view class="prop-field">
              <view class="prop-row prop-between">
                <view class="label">
                  图片附件（选填）
                </view>
                <view class="muted">
                  {{ editing.images.length }} / 9
                </view>
              </view>
              <view class="photo-grid">
                <view v-for="(url, idx) in editing.images" :key="url" class="photo-thumb">
                  <image :src="url" mode="aspectFill" class="thumb-img" />
                  <view class="thumb-del" @click="removeImage(idx)">
                    ×
                  </view>
                </view>
                <view v-if="editing.images.length < 9" class="photo-add" @click="chooseImages">
                  <view class="i-lucide-image-plus ic-33" />
                  <text>{{ uploadingImg ? '上传中' : '上传图片' }}</text>
                </view>
              </view>
            </view>

            <picker mode="date" :value="editing.expireDate" @change="onExpireDateChange">
              <view class="prop-form-row">
                <view class="row-label">
                  有效期至
                </view>
                <view class="row-value">
                  {{ editing.expireDate || '不限（点击选择日期）' }}
                </view>
                <view v-if="editing.expireDate" class="clear-link" @click.stop="editing.expireDate = ''">
                  清除
                </view>
                <view class="i-lucide-chevron-right ic-29 muted" />
              </view>
            </picker>
          </view>
        </template>
      </template>
    </view>

    <view v-if="mode === 'edit' && !ctxError" class="prop-footer">
      <view class="dual-buttons">
        <view class="prop-btn secondary" @click="saveAnnouncement(false)">
          <text>{{ saving ? '保存中...' : editing.id ? '保存修改' : '存草稿' }}</text>
        </view>
        <view class="prop-btn primary" @click="saveAnnouncement(true)">
          <text>{{ editing.status === 'PUBLISHED' ? '保存更新' : '保存并发布' }}</text>
          <view class="i-lucide-arrow-right ic-33" />
        </view>
      </view>
    </view>

    <StaffTabbar v-if="mode === 'list'" active-action="announcement" />
  </view>
</template>

<style lang="scss" scoped>
@import '../styles/property-theme.scss';

.content {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 24rpx 28rpx 32rpx;
  padding-bottom: calc(124rpx + env(safe-area-inset-bottom) + 24rpx);

  &.with-footer {
    padding-bottom: calc(160rpx + env(safe-area-inset-bottom));
  }
}

.new-btn {
  height: 68rpx;
  padding: 0 22rpx;
  font-size: 24rpx;
}

.ann-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.ann-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #0f172a;
  margin-top: 10rpx;
}

.ann-preview {
  font-size: 24rpx;
  color: #475569;
  line-height: 36rpx;
  margin-top: 8rpx;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ann-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16rpx;
  padding-top: 14rpx;
  border-top: 2rpx solid #f1f5f9;
  font-size: 22rpx;
}

.ann-actions {
  display: flex;
  gap: 10rpx;
}

.mini-btn {
  height: 64rpx;
  padding: 0 22rpx;
  font-size: 23rpx;
}

.edit-card {
  display: flex;
  flex-direction: column;
  gap: 22rpx;
}

.notice-copy {
  min-height: 260rpx;
}

.photo-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
}

.photo-thumb {
  position: relative;
  width: 144rpx;
  height: 144rpx;
  border-radius: 14rpx;
  overflow: hidden;
  border: 2rpx solid #e2e8f0;
}

.thumb-img {
  width: 100%;
  height: 100%;
}

.thumb-del {
  position: absolute;
  right: 0;
  top: 0;
  width: 40rpx;
  height: 40rpx;
  background: rgba(15, 23, 42, 0.65);
  color: #ffffff;
  text-align: center;
  line-height: 38rpx;
  font-size: 26rpx;
}

.photo-add {
  width: 144rpx;
  height: 144rpx;
  border-radius: 14rpx;
  border: 2rpx dashed #93c5fd;
  background: #eff6ff;
  color: #1e40af;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
  font-size: 22rpx;
}

.clear-link {
  font-size: 22rpx;
  color: #b91c1c;
  padding: 4rpx 10rpx;
}
</style>
