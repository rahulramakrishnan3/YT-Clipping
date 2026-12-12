export interface VideoMetadata {
  id: string
  title: string
  duration: number
  thumbnailUrl?: string
  channelName?: string
  channelId?: string
  url: string
  formats?: VideoFormat[]
  subtitles?: SubtitleInfo[]
}

export interface VideoFormat {
  formatId: string
  ext: string
  resolution?: string
  fps?: number
  vcodec?: string
  acodec?: string
  filesize?: number
  url: string
  protocol?: string
  height?: number
  width?: number
}

export interface SubtitleInfo {
  lang: string
  name: string
  url: string
  ext: string
}

export interface ViralMoment {
  start: number
  end: number
  score: number
  label: string
  previewUrl?: string
  reason?: string
}

export interface ClipSettings {
  aspectRatio: '16:9' | '9:16' | '1:1' | '4:5'
  quality: '720p' | '1080p' | '4k'
  captions: boolean
  captionStyle?: CaptionStyle
  watermark?: string
  introOutro?: { intro?: string; outro?: string }
}

export interface CaptionStyle {
  fontSize: number
  fontFamily: string
  color: string
  outlineColor: string
  outlineWidth: number
  position: 'bottom' | 'top' | 'center'
  animation: 'none' | 'karaoke' | 'fade' | 'typewriter'
}

export interface CreateClipInput {
  videoId: string
  startTime: number
  endTime: number
  settings?: Partial<ClipSettings>
}

export interface JobInput {
  type: 'ANALYZE_VIDEO' | 'EXTRACT_CLIP' | 'GENERATE_CAPTIONS' | 'GENERATE_THUMBNAIL'
  videoId?: string
  clipId?: string
  params: Record<string, unknown>
}

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export type JobType = 'ANALYZE_VIDEO' | 'EXTRACT_CLIP' | 'GENERATE_CAPTIONS' | 'GENERATE_THUMBNAIL'
export type JobStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
export type ClipStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'