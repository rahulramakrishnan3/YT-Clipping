import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'

class ApiClient {
  private client: AxiosInstance
  
  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    })
    
    this.client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      const token = localStorage.getItem('token')
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`
      }
      return config
    })
    
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          window.location.href = '/login'
        }
        return Promise.reject(error)
      }
    )
  }
  
  // Auth
  async register(email: string, password: string, name?: string) {
    const response = await this.client.post('/auth/register', { email, password, name })
    return response.data
  }
  
  async login(email: string, password: string) {
    const response = await this.client.post('/auth/login', { email, password })
    return response.data
  }
  
  async getMe() {
    const response = await this.client.get('/auth/me')
    return response.data
  }
  
  // Videos
  async analyzeVideo(url: string) {
    const response = await this.client.post('/analyze', { url })
    return response.data
  }
  
  async getAnalysisJob(jobId: string) {
    const response = await this.client.get(`/analyze/${jobId}`)
    return response.data
  }
  
  async getVideo(videoId: string) {
    const response = await this.client.get(`/videos/${videoId}`)
    return response.data
  }
  
  // Clips
  async createClip(data: {
    videoId: string
    startTime: number
    endTime: number
    settings?: any
  }) {
    const response = await this.client.post('/clips', data)
    return response.data
  }
  
  async getClips(page = 1, pageSize = 20, status?: string) {
    const params = new URLSearchParams({ page: page.toString(), pageSize: pageSize.toString() })
    if (status) params.append('status', status)
    const response = await this.client.get(`/clips?${params.toString()}`)
    return response.data
  }
  
  async getClip(clipId: string) {
    const response = await this.client.get(`/clips/${clipId}`)
    return response.data
  }
  
  async deleteClip(clipId: string) {
    const response = await this.client.delete(`/clips/${clipId}`)
    return response.data
  }
  
  // Clip file access
  getClipUrl(clipId: string): string {
    return `${API_URL}/clips/${clipId}/file`
  }
  
  getThumbnailUrl(clipId: string): string {
    return `${API_URL}/clips/${clipId}/thumbnail`
  }
}

export const api = new ApiClient()