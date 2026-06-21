import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  StreetArchive,
  MovingRecord,
  CityStory,
  IdentityCard,
  UserProfile,
  PackedItem,
  PrivateNote,
  BreadcrumbItem,
  StreetCategory,
} from '@/types'
import { cityStories as initialCityStories } from '@/data/cityStories'

const VALID_CATEGORIES: StreetCategory[] = ['招牌', '涂鸦', '小广告', '方言标语', '其他']

function normalizeCategory(category: unknown): StreetCategory {
  if (typeof category === 'string' && VALID_CATEGORIES.includes(category as StreetCategory)) {
    return category as StreetCategory
  }
  return '其他'
}

function normalizeArchive(raw: Record<string, unknown>): StreetArchive {
  return {
    id: typeof raw.id === 'string' ? raw.id : `archive-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    imageUrl: typeof raw.imageUrl === 'string' ? raw.imageUrl : '',
    title: typeof raw.title === 'string' ? raw.title : '未命名档案',
    category: normalizeCategory(raw.category),
    story: typeof raw.story === 'string' ? raw.story : '',
    elements: Array.isArray(raw.elements)
      ? raw.elements
          .filter((e) => e && typeof e === 'object')
          .map((e: Record<string, unknown>) => ({
            label: typeof e.label === 'string' ? e.label : '未命名元素',
            x: typeof e.x === 'number' ? e.x : 50,
            y: typeof e.y === 'number' ? e.y : 50,
          }))
      : [],
    keywords: Array.isArray(raw.keywords)
      ? raw.keywords.filter((k) => typeof k === 'string')
      : [],
    notes: Array.isArray(raw.notes)
      ? raw.notes
          .filter((n) => n && typeof n === 'object')
          .map((n: Record<string, unknown>) => ({
            id: typeof n.id === 'string' ? n.id : `note-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            content: typeof n.content === 'string' ? n.content : '',
            createdAt: typeof n.createdAt === 'number' ? n.createdAt : Date.now(),
          }))
      : [],
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
  }
}

function normalizeArchivesList(archives: unknown): StreetArchive[] {
  if (!Array.isArray(archives)) return []
  return archives
    .filter((a) => a && typeof a === 'object')
    .map((a) => normalizeArchive(a as Record<string, unknown>))
}

interface AppState {
  profile: UserProfile
  archives: StreetArchive[]
  movingRecords: MovingRecord[]
  currentPackingItems: PackedItem[]
  cityStories: CityStory[]
  identityCards: IdentityCard[]
  breadcrumbs: BreadcrumbItem[]
  setProfile: (profile: UserProfile) => void
  addArchive: (archive: StreetArchive) => void
  removeArchive: (id: string) => void
  addNote: (archiveId: string, content: string) => void
  removeNote: (archiveId: string, noteId: string) => void
  addBreadcrumb: (item: BreadcrumbItem) => void
  clearBreadcrumbs: () => void
  popBreadcrumbTo: (archiveId: string) => void
  addMovingRecord: (record: MovingRecord) => void
  setCurrentPackingItems: (items: PackedItem[]) => void
  unlockStory: (storyId: string) => void
  addIdentityCard: (card: IdentityCard) => void
  exportData: () => string
  importData: (data: string) => { success: boolean; message: string }
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      profile: {
        nickname: '流动少年',
        avatar: '🧑',
      },
      archives: [],
      movingRecords: [],
      currentPackingItems: [],
      cityStories: initialCityStories,
      identityCards: [],
      breadcrumbs: [],
      setProfile: (profile) => set({ profile }),
      addArchive: (archive) =>
        set((state) => ({ archives: [archive, ...state.archives] })),
      removeArchive: (id) =>
        set((state) => ({ archives: state.archives.filter((a) => a.id !== id) })),
      addNote: (archiveId, content) => {
        const newNote: PrivateNote = {
          id: `note-${Date.now()}`,
          content,
          createdAt: Date.now(),
        }
        set((state) => ({
          archives: state.archives.map((a) =>
            a.id === archiveId
              ? { ...a, notes: [newNote, ...a.notes] }
              : a,
          ),
        }))
      },
      removeNote: (archiveId, noteId) =>
        set((state) => ({
          archives: state.archives.map((a) =>
            a.id === archiveId
              ? { ...a, notes: a.notes.filter((n) => n.id !== noteId) }
              : a,
          ),
        })),
      addBreadcrumb: (item) =>
        set((state) => {
          const existingIndex = state.breadcrumbs.findIndex(
            (b) => b.archiveId === item.archiveId,
          )
          if (existingIndex !== -1) {
            return {
              breadcrumbs: state.breadcrumbs.slice(0, existingIndex + 1),
            }
          }
          return {
            breadcrumbs: [...state.breadcrumbs, item],
          }
        }),
      clearBreadcrumbs: () => set({ breadcrumbs: [] }),
      popBreadcrumbTo: (archiveId) =>
        set((state) => {
          const index = state.breadcrumbs.findIndex(
            (b) => b.archiveId === archiveId,
          )
          if (index !== -1) {
            return {
              breadcrumbs: state.breadcrumbs.slice(0, index + 1),
            }
          }
          return state
        }),
      addMovingRecord: (record) =>
        set((state) => ({ movingRecords: [record, ...state.movingRecords] })),
      setCurrentPackingItems: (items) => set({ currentPackingItems: items }),
      unlockStory: (storyId) =>
        set((state) => ({
          cityStories: state.cityStories.map((s) =>
            s.id === storyId ? { ...s, unlocked: true } : s,
          ),
        })),
      addIdentityCard: (card) =>
        set((state) => ({ identityCards: [card, ...state.identityCards] })),
      exportData: () => {
        const state = get()
        const exportObj = {
          version: '1.0',
          exportedAt: Date.now(),
          profile: state.profile,
          archives: state.archives,
          movingRecords: state.movingRecords,
          currentPackingItems: state.currentPackingItems,
          cityStories: state.cityStories,
          identityCards: state.identityCards,
        }
        return JSON.stringify(exportObj, null, 2)
      },
      importData: (dataString) => {
        try {
          const data = JSON.parse(dataString)
          if (!data || typeof data !== 'object') {
            return { success: false, message: '无效的数据格式' }
          }
          const normalizedArchives = normalizeArchivesList(data.archives)
          const hasValidData = Array.isArray(data.archives) || data.profile || data.movingRecords
          if (!hasValidData) {
            return { success: false, message: '未找到有效的档案数据' }
          }
          set({
            profile: data.profile && typeof data.profile === 'object'
              ? {
                  nickname: typeof data.profile.nickname === 'string' ? data.profile.nickname : '流动少年',
                  avatar: typeof data.profile.avatar === 'string' ? data.profile.avatar : '🧑',
                }
              : get().profile,
            archives: normalizedArchives,
            movingRecords: Array.isArray(data.movingRecords) ? data.movingRecords : [],
            currentPackingItems: Array.isArray(data.currentPackingItems) ? data.currentPackingItems : [],
            cityStories: Array.isArray(data.cityStories) ? data.cityStories : initialCityStories,
            identityCards: Array.isArray(data.identityCards) ? data.identityCards : [],
          })
          return {
            success: true,
            message: `导入成功，共恢复 ${normalizedArchives.length} 个档案`,
          }
        } catch (e) {
          return { success: false, message: '数据解析失败，请检查文件格式' }
        }
      },
    }),
    {
      name: 'street-museum-storage',
      version: 1,
      migrate: (persistedState: unknown, version) => {
        try {
          if (!persistedState || typeof persistedState !== 'object') {
            return undefined as unknown as AppState
          }

          let state = persistedState as Record<string, unknown>

          if (state.state && typeof state.state === 'object') {
            state = state.state as Record<string, unknown>
          }

          state.archives = normalizeArchivesList(state.archives)

          if (!Array.isArray(state.breadcrumbs)) {
            state.breadcrumbs = []
          }

          if (!state.profile || typeof state.profile !== 'object') {
            state.profile = { nickname: '流动少年', avatar: '🧑' }
          } else {
            const p = state.profile as Record<string, unknown>
            state.profile = {
              nickname: typeof p.nickname === 'string' ? p.nickname : '流动少年',
              avatar: typeof p.avatar === 'string' ? p.avatar : '🧑',
            }
          }
          if (!Array.isArray(state.movingRecords)) {
            state.movingRecords = []
          }
          if (!Array.isArray(state.currentPackingItems)) {
            state.currentPackingItems = []
          }
          if (!Array.isArray(state.cityStories)) {
            state.cityStories = initialCityStories
          }
          if (!Array.isArray(state.identityCards)) {
            state.identityCards = []
          }

          return state as unknown as AppState
        } catch (e) {
          console.error('Migration failed:', e)
          return undefined as unknown as AppState
        }
      },
    },
  ),
)
