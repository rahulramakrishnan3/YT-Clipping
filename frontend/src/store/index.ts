import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface User {
  id: string
  email: string
  name?: string
  avatarUrl?: string
}

interface VideoMetadata {
  id: string
  youtubeId: string
  title: string
  duration: number
  thumbnailUrl?: string
  channelName?: string
  channelId?: string
  url: string
  formats?: any[]
  subtitles?: any[]
}

interface ViralMoment {
  start: number
  end: number
  score: number
  label: string
  previewUrl?: string
  reason?: string
}

interface Clip {
  id: string
  videoId: string
  startTime: number
  endTime: number
  duration: number
  aspectRatio: string
  title?: string
  description?: string
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  outputUrl?: string
  outputPath?: string
  thumbnailUrl?: string
  settings?: any
  errorMessage?: string
  createdAt: string
  updatedAt: string
  video?: VideoMetadata
}

interface Job {
  id: string
  type: string
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  progress: number
  input: any
  output?: any
  errorMessage?: string
}

interface AppState {
  user: User | null
  token: string | null
  currentVideo: VideoMetadata | null
  viralMoments: ViralMoment[]
  analysisJob: Job | null
  clips: Clip[]
  clipsPagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
  selectedClip: Clip | null
  isLoading: boolean
  error: string | null
  
  // Actions
  setAuth: (user: User, token: string) => void
  logout: () => void
  setCurrentVideo: (video: VideoMetadata | null) => void
  setViralMoments: (moments: ViralMoment[]) => void
  setAnalysisJob: (job: Job | null) => void
  updateAnalysisJobProgress: (progress: number, output?: any) => void
  setClips: (clips: Clip[], pagination?: any) => void
  addClip: (clip: Clip) => void
  updateClip: (clipId: string, updates: Partial<Clip>) => void
  removeClip: (clipId: string) => void
  setSelectedClip: (clip: Clip | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      currentVideo: null,
      viralMoments: [],
      analysisJob: null,
      clips: [],
      clipsPagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
      selectedClip: null,
      isLoading: false,
      error: null,
      
      setAuth: (user, token) => {
        localStorage.setItem('token', token)
        localStorage.setItem('user', JSON.stringify(user))
        set({ user, token })
      },
      
      logout: () => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        set({ user: null, token: null, clips: [], currentVideo: null, viralMoments: [] })
      },
      
      setCurrentVideo: (video) => set({ currentVideo: video }),
      
      setViralMoments: (moments) => set({ viralMoments: moments }),
      
      setAnalysisJob: (job) => set({ analysisJob: job }),
      
      updateAnalysisJobProgress: (progress, output) => set((state) => ({
        analysisJob: state.analysisJob ? { ...state.analysisJob, progress, output } : null
      })),
      
      setClips: (clips, pagination) => set({ clips, clipsPagination: pagination || { page: 1, pageSize: 20, total: 0, totalPages: 0 } }),
      
      addClip: (clip) => set((state) => ({ clips: [clip, ...state.clips] })),
      
      updateClip: (clipId, updates) => set((state) => ({
        clips: state.clips.map((c) => c.id === clipId ? { ...c, ...updates } : c),
        selectedClip: state.selectedClip?.id === clipId ? { ...state.selectedClip, ...updates } : state.selectedClip
      })),
      
      removeClip: (clipId) => set((state) => ({
        clips: state.clips.filter((c) => c.id !== clipId),
        selectedClip: state.selectedClip?.id === clipId ? null : state.selectedClip
      })),
      
      setSelectedClip: (clip) => set({ selectedClip: clip }),
      
      setLoading: (loading) => set({ isLoading: loading }),
      
      setError: (error) => set({ error }),
    }),
    {
      name: 'clipper-storage',
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
)