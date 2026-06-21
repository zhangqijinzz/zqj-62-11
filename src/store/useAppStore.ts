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
} from '@/types'
import { cityStories as initialCityStories } from '@/data/cityStories'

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
          if (!data.version || !data.archives) {
            return { success: false, message: '无效的数据格式' }
          }
          set({
            profile: data.profile || get().profile,
            archives: data.archives || [],
            movingRecords: data.movingRecords || [],
            currentPackingItems: data.currentPackingItems || [],
            cityStories: data.cityStories || initialCityStories,
            identityCards: data.identityCards || [],
          })
          return { success: true, message: '导入成功' }
        } catch (e) {
          return { success: false, message: '数据解析失败' }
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

          if (version === 0) {
            if (Array.isArray(state.archives)) {
              state.archives = (state.archives as Record<string, unknown>[]).map((archive) => ({
                ...archive,
                keywords: Array.isArray(archive.keywords) ? archive.keywords : [],
                notes: Array.isArray(archive.notes) ? archive.notes : [],
              }))
            }
          }

          if (!Array.isArray(state.breadcrumbs)) {
            state.breadcrumbs = []
          }

          if (!state.profile) {
            state.profile = { nickname: '流动少年', avatar: '🧑' }
          }
          if (!Array.isArray(state.archives)) {
            state.archives = []
          }
          if (!Array.isArray(state.movingRecords)) {
            state.movingRecords = []
          }
          if (!Array.isArray(state.currentPackingItems)) {
            state.currentPackingItems = []
          }
          if (!Array.isArray(state.cityStories)) {
            state.cityStories = []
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
