<script lang="ts" setup>
import type { ActivityItem, ActivityStatus, ActivityType } from '@/api/property/activity'
import dayjs from 'dayjs'
import { reactive, ref } from 'vue'
import { uploadFile } from '@/api/infra/file'
import {
  ACTIVITY_STATUS_NAMES,
  ACTIVITY_TYPE_NAMES,
  changeActivityStatus,
  createActivity,
  getActivities,
  updateActivity,
} from '@/api/property/activity'
import { propertyCommandKey } from '@/api/property/common'
import { toLoginPage } from '@/utils/toLoginPage'
import StaffTabbar from '../components/staff-tabbar.vue'
import { usePropertyContext } from '../composables/usePropertyContext'

defineOptions({ name: 'PropertyStaffActivity' })

definePage({
  excludeLoginPath: true,
  style: {
    navigationBarTitleText: '活动发布',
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
const statusFilter = ref<'' | ActivityStatus>('')
const titleKeyword = ref('')
const loading = ref(false)
const loadingMore = ref(false)
const listError = ref('')
const items = ref<ActivityItem[]>([])
const pageNo = ref(1)
const total = ref(0)
const canManage = ref(false)
const actingId = ref('')

const activityTypeOptions: Array<{ key: ActivityType, label: string }> = [
  { key: 'COMMUNITY', label: '社区活动' },
  { key: 'CULTURE', label: '文化交流' },
  { key: 'SERVICE', label: '便民服务' },
  { key: 'FAMILY', label: '亲子家庭' },
  { key: 'OTHER', label: '其他活动' },
]

const editing = reactive({
  id: '',
  version: 1,
  status: 'DRAFT' as string,
  title: '',
  activityType: 'COMMUNITY' as ActivityType,
  location: '',
  description: '',
  coverImage: '',
  startDate: dayjs().add(1, 'day').format('YYYY-MM-DD'),
  startTime: '14:00',
  endDate: dayjs().add(1, 'day').format('YYYY-MM-DD'),
  endTime: '17:00',
})
const uploadingCover = ref(false)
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
    const res = await getActivities(projectId.value, {
      pageNo: nextPage,
      pageSize: 20,
      status: statusFilter.value || undefined,
      title: titleKeyword.value.trim() || undefined,
    })
    const list = res.list || []
    items.value = append ? [...items.value, ...list] : list
    total.value = res.total ?? items.value.length
    pageNo.value = nextPage
    canManage.value = res.canManage
  } catch (err: any) {
    listError.value = err?.msg || err?.message || '加载活动列表失败'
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
  const tomorrow = dayjs().add(1, 'day').format('YYYY-MM-DD')
  editing.id = ''
  editing.version = 1
  editing.status = 'DRAFT'
  editing.title = ''
  editing.activityType = 'COMMUNITY'
  editing.location = ''
  editing.description = ''
  editing.coverImage = ''
  editing.startDate = tomorrow
  editing.startTime = '14:00'
  editing.endDate = tomorrow
  editing.endTime = '17:00'
  mode.value = 'edit'
}

function openEdit(item: ActivityItem) {
  editing.id = item.id
  editing.version = item.version
  editing.status = item.status
  editing.title = item.title
  editing.activityType = (item.activityType as ActivityType) || 'COMMUNITY'
  editing.location = item.location || ''
  editing.description = item.description || ''
  editing.coverImage = item.coverImage || ''
  editing.startDate = dayjs(item.startAt).format('YYYY-MM-DD')
  editing.startTime = dayjs(item.startAt).format('HH:mm')
  editing.endDate = dayjs(item.endAt).format('YYYY-MM-DD')
  editing.endTime = dayjs(item.endAt).format('HH:mm')
  mode.value = 'edit'
}

function pickType() {
  if (editing.status === 'ENDED')
    return
  uni.showActionSheet({
    itemList: activityTypeOptions.map(t => t.label),
    success: (res) => {
      const picked = activityTypeOptions[res.tapIndex]
      if (picked)
        editing.activityType = picked.key
    },
  })
}

function uploadCover() {
  if (uploadingCover.value || editing.status === 'ENDED')
    return
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const path = res.tempFilePaths[0]
      if (!path)
        return
      uploadingCover.value = true
      try {
        editing.coverImage = await uploadFile(path, 'activity')
        uni.showToast({ title: '封面已上传', icon: 'success' })
      } catch (err: any) {
        uni.showToast({ title: err?.message || '上传失败', icon: 'none' })
      } finally {
        uploadingCover.value = false
      }
    },
  })
}

function toIsoOffset(dateStr: string, timeStr: string): string {
  return `${dateStr}T${timeStr}:00+08:00`
}

async function saveActivity(andPublish: boolean) {
  if (saving.value || editing.status === 'ENDED')
    return
  if (!editing.title.trim()) {
    uni.showToast({ title: '请填写活动名称', icon: 'none' })
    return
  }
  const startAt = toIsoOffset(editing.startDate, editing.startTime)
  const endAt = toIsoOffset(editing.endDate, editing.endTime)
  if (!dayjs(endAt).isAfter(dayjs(startAt))) {
    uni.showToast({ title: '结束时间必须晚于开始时间', icon: 'none' })
    return
  }

  saving.value = true
  try {
    const payload = {
      title: editing.title.trim(),
      activityType: editing.activityType,
      description: editing.description.trim() || undefined,
      location: editing.location.trim() || undefined,
      coverImage: editing.coverImage || undefined,
      startAt,
      endAt,
    }
    let saved: ActivityItem
    if (editing.id) {
      saved = await updateActivity(
        projectId.value,
        editing.id,
        { ...payload, expectedVersion: editing.version },
        propertyCommandKey(),
      )
    } else {
      saved = await createActivity(projectId.value, payload, propertyCommandKey())
    }

    if (andPublish && saved.status === 'DRAFT') {
      saved = await changeActivityStatus(
        projectId.value,
        saved.id,
        { action: 'PUBLISH', expectedVersion: saved.version },
        propertyCommandKey(),
      )
      uni.showToast({ title: '活动已发布', icon: 'success' })
    } else {
      uni.showToast({ title: editing.id ? '活动已更新' : '草稿已保存', icon: 'success' })
    }
    mode.value = 'list'
    await loadList()
  } catch {
    /* 拦截器已提示 */
  } finally {
    saving.value = false
  }
}

async function runStatusAction(item: ActivityItem, action: 'END' | 'PUBLISH') {
  if (actingId.value || !canManage.value)
    return
  actingId.value = item.id
  try {
    await changeActivityStatus(
      projectId.value,
      item.id,
      { action, expectedVersion: item.version },
      propertyCommandKey(),
    )
    uni.showToast({ title: action === 'PUBLISH' ? '活动已发布' : '活动已结束', icon: 'success' })
    await loadList()
  } catch {
    /* 拦截器已提示 */
  } finally {
    actingId.value = ''
  }
}

function statusPill(status: string) {
  if (status === 'PUBLISHED')
    return 'cobalt'
  if (status === 'ENDED')
    return 'gray'
  return 'amber'
}

function formatRange(startAt: string, endAt: string): string {
  return `${dayjs(startAt).format('MM-DD HH:mm')} ~ ${dayjs(endAt).format('MM-DD HH:mm')}`
}
</script>

<template>
  <view class="prop-page">
    <view class="content" :class="{ 'with-footer': mode === 'edit' && editing.status !== 'ENDED' }">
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
        <text>正在加载活动上下文...</text>
      </view>

      <template v-else>
        <view class="prop-topbar">
          <view class="project-chip" @click="onPickProject">
            <text class="project-chip-text">{{ activeProject?.name || '选择项目' }}</text>
            <view v-if="projects.length > 1" class="i-lucide-chevron-down ic-25" />
          </view>
          <view v-if="mode === 'list' && canManage" class="prop-btn primary new-btn" @click="openCreate">
            + 新建活动
          </view>
          <view v-else-if="mode === 'edit'" class="text-action" @click="mode = 'list'">
            返回列表
          </view>
        </view>

        <!-- 列表模式 -->
        <template v-if="mode === 'list'">
          <view class="prop-search">
            <view class="i-lucide-search ic-31" />
            <input
              v-model="titleKeyword"
              class="search-input"
              placeholder="按活动名称检索"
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
                { key: 'ENDED', label: '已结束' },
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
            <text>正在加载活动列表...</text>
          </view>

          <view v-else-if="items.length === 0" class="prop-state-card">
            <view class="state-title">
              当前项目暂无社区活动
            </view>
            <view class="state-desc">
              点击右上角「新建活动」创建活动草稿或发布活动
            </view>
          </view>

          <view v-else class="act-list">
            <view
              v-for="item in items"
              :key="item.id"
              class="prop-card act-card"
              @click="canManage && openEdit(item)"
            >
              <view class="prop-row prop-between">
                <text class="pill gray">{{ ACTIVITY_TYPE_NAMES[item.activityType as ActivityType] || item.activityType }}</text>
                <text class="pill" :class="statusPill(item.status)">
                  {{ ACTIVITY_STATUS_NAMES[item.status] || item.status }}
                </text>
              </view>
              <view class="act-title">
                {{ item.title }}
              </view>
              <view class="act-meta">
                <view class="meta-line">
                  <view class="i-lucide-calendar-days ic-25" />
                  <text>{{ formatRange(item.startAt, item.endAt) }}</text>
                </view>
                <view v-if="item.location" class="meta-line">
                  <view class="i-lucide-map-pin ic-25" />
                  <text>{{ item.location }}</text>
                </view>
              </view>
              <view class="act-footer" @click.stop>
                <text class="muted">已签到 {{ item.signInCount }} 人</text>
                <view v-if="canManage" class="act-actions">
                  <view v-if="item.status !== 'ENDED'" class="prop-btn secondary mini-btn" @click="openEdit(item)">
                    编辑
                  </view>
                  <view v-if="item.status === 'DRAFT'" class="prop-btn primary mini-btn" @click="runStatusAction(item, 'PUBLISH')">
                    发布
                  </view>
                  <view v-else-if="item.status === 'PUBLISHED'" class="prop-btn danger mini-btn" @click="runStatusAction(item, 'END')">
                    结束
                  </view>
                </view>
              </view>
            </view>
            <view v-if="items.length < total" class="prop-btn secondary" @click="loadList(true)">
              {{ loadingMore ? '加载中...' : `加载更多 (${items.length}/${total})` }}
            </view>
          </view>
        </template>

        <!-- 编辑模式 -->
        <template v-else>
          <view class="prop-card edit-card">
            <view class="prop-row prop-between">
              <view class="eyebrow">
                {{ activeProject?.name }} · {{ employeeName || '员工' }}
              </view>
              <view class="pill" :class="statusPill(editing.status)">
                {{ ACTIVITY_STATUS_NAMES[editing.status] || editing.status }}
              </view>
            </view>

            <!-- 活动封面 -->
            <view class="activity-cover" @click="uploadCover">
              <image v-if="editing.coverImage" class="cover-img" :src="editing.coverImage" mode="aspectFill" />
              <view v-else class="cover-placeholder">
                <view class="i-lucide-image-plus ic-42" />
                <text>{{ uploadingCover ? '封面上传中...' : '点击上传活动封面（选填）' }}</text>
              </view>
              <view v-if="editing.coverImage && editing.status !== 'ENDED'" class="cover-change">
                <view class="i-lucide-image ic-25" />
                <text>更换封面</text>
              </view>
            </view>

            <view class="prop-field">
              <view class="label">
                活动名称 <text class="required">*</text>
              </view>
              <input
                v-model="editing.title"
                :disabled="editing.status === 'ENDED'"
                class="field-input"
                placeholder="请输入活动名称"
              >
            </view>

            <view class="prop-form-row" @click="pickType">
              <view class="row-label">
                <view class="i-lucide-tag ic-29 muted" />
                <text>活动类型</text>
              </view>
              <view class="row-value">
                {{ ACTIVITY_TYPE_NAMES[editing.activityType] }}
              </view>
              <view class="i-lucide-chevron-right ic-29 muted" />
            </view>

            <view class="prop-field">
              <view class="label">
                开始时间 <text class="required">*</text>
              </view>
              <view class="dt-row">
                <picker
                  mode="date"
                  :disabled="editing.status === 'ENDED'"
                  :value="editing.startDate"
                  class="flex-1"
                  @change="(e: any) => editing.startDate = e.detail.value"
                >
                  <view class="dt-box">
                    {{ editing.startDate }}
                  </view>
                </picker>
                <picker
                  mode="time"
                  :disabled="editing.status === 'ENDED'"
                  :value="editing.startTime"
                  class="time-picker"
                  @change="(e: any) => editing.startTime = e.detail.value"
                >
                  <view class="dt-box">
                    {{ editing.startTime }}
                  </view>
                </picker>
              </view>
            </view>

            <view class="prop-field">
              <view class="label">
                结束时间 <text class="required">*</text>
              </view>
              <view class="dt-row">
                <picker
                  mode="date"
                  :disabled="editing.status === 'ENDED'"
                  :value="editing.endDate"
                  class="flex-1"
                  @change="(e: any) => editing.endDate = e.detail.value"
                >
                  <view class="dt-box">
                    {{ editing.endDate }}
                  </view>
                </picker>
                <picker
                  mode="time"
                  :disabled="editing.status === 'ENDED'"
                  :value="editing.endTime"
                  class="time-picker"
                  @change="(e: any) => editing.endTime = e.detail.value"
                >
                  <view class="dt-box">
                    {{ editing.endTime }}
                  </view>
                </picker>
              </view>
            </view>

            <view class="prop-field">
              <view class="label">
                活动地点
              </view>
              <input
                v-model="editing.location"
                :disabled="editing.status === 'ENDED'"
                class="field-input"
                placeholder="例如：中心广场 / 社区活动室"
              >
            </view>

            <view class="prop-field">
              <view class="label">
                活动介绍
              </view>
              <textarea
                v-model="editing.description"
                :disabled="editing.status === 'ENDED'"
                class="field-textarea"
                placeholder="请输入活动内容介绍与参与须知"
              />
            </view>
          </view>
        </template>
      </template>
    </view>

    <view v-if="canManage && mode === 'edit' && editing.status !== 'ENDED' && !ctxError" class="prop-footer">
      <view class="dual-buttons">
        <view class="prop-btn secondary" @click="saveActivity(false)">
          <text>{{ saving ? '保存中...' : editing.id ? '保存修改' : '存草稿' }}</text>
        </view>
        <view class="prop-btn primary" @click="saveActivity(true)">
          <text>{{ editing.status === 'PUBLISHED' ? '保存更新' : '保存并发布' }}</text>
          <view class="i-lucide-arrow-right ic-33" />
        </view>
      </view>
    </view>

    <StaffTabbar v-if="mode === 'list'" active-action="activity" />
  </view>
</template>

<style lang="scss" scoped>
@import '../styles/property-theme.scss';

.content {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  padding: 24rpx 28rpx 32rpx;
  padding-bottom: calc(156rpx + env(safe-area-inset-bottom));

  &.with-footer {
    padding-bottom: calc(160rpx + env(safe-area-inset-bottom));
  }
}

.new-btn {
  height: 68rpx;
  padding: 0 22rpx;
  font-size: 24rpx;
}

.act-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.act-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #0f172a;
  margin-top: 10rpx;
}

.act-meta {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  margin-top: 10rpx;
}

.meta-line {
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: 23rpx;
  color: #64748b;
}

.act-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16rpx;
  padding-top: 14rpx;
  border-top: 2rpx solid #f1f5f9;
  font-size: 22rpx;
}

.act-actions {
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
  gap: 20rpx;
}

.activity-cover {
  height: 200rpx;
  position: relative;
  border-radius: 16rpx;
  overflow: hidden;
  background: #eff6ff;
  border: 2rpx dashed #93c5fd;
}

.cover-img {
  width: 100%;
  height: 100%;
}

.cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  color: #1e40af;
  font-size: 24rpx;
}

.cover-change {
  position: absolute;
  right: 16rpx;
  top: 16rpx;
  background: rgba(255, 255, 255, 0.94);
  border-radius: 12rpx;
  height: 54rpx;
  padding: 0 16rpx;
  font-size: 22rpx;
  display: flex;
  align-items: center;
  gap: 8rpx;
  color: #1e40af;
  font-weight: 500;
}

.dt-row {
  display: flex;
  gap: 14rpx;
}

.flex-1 {
  flex: 1;
}
.time-picker {
  width: 200rpx;
}

.dt-box {
  height: 80rpx;
  line-height: 76rpx;
  border: 2rpx solid #cbd5e1;
  border-radius: 14rpx;
  padding: 0 22rpx;
  font-size: 26rpx;
  color: #0f172a;
  background: #ffffff;
  box-sizing: border-box;
}
</style>
