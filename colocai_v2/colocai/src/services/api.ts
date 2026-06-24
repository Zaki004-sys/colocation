import axios from 'axios'
import type {
  AuthResponse,
  MatchesResponse,
  LikeResponse,
  ConversationsResponse,
  ThreadResponse,
  SendMessageResponse,
  Profile,
} from '../types'
import { MOCK_PROFILES, getMatchedProfiles } from './mockData'

// ─── Axios Instance ───────────────────────────────────────────────────────────

function resolveApiBase(): string {
  const raw = (import.meta.env.VITE_API_URL as string | undefined)?.trim()
  if (!raw) return '/api'
  const base = raw.replace(/\/$/, '')
  return base.endsWith('/api') ? base : `${base}/api`
}

export const apiClient = axios.create({
  baseURL: resolveApiBase(),
  headers: { 'Content-Type': 'application/json' },
})

// ─── Request interceptor — inject Bearer token ────────────────────────────────

apiClient.interceptors.request.use(config => {
  const token = localStorage.getItem('colocai_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ─── Response interceptor — centralised error handling ────────────────────────

apiClient.interceptors.response.use(
  response => response,
  error => {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status
      const message =
        (error.response?.data as { message?: string })?.message ??
        (status === 503
          ? 'Service indisponible (souvent : MongoDB non démarré).'
          : error.message ?? 'Erreur serveur')
      const enriched = new Error(message) as Error & {
        status?: number
        code?: string
      }
      enriched.status = status
      enriched.code = (error.response?.data as { code?: string })?.code
      return Promise.reject(enriched)
    }
    if (error instanceof TypeError) {
      return Promise.reject(
        new Error(
          "Impossible de joindre l'API. Lance le backend : `npm run server` (port 3001) avec le frontend (`npm run dev`).",
        ),
      )
    }
    return Promise.reject(error)
  },
)

// ─── JSON-Server client (used for demo mock data) ─────────────────────────────

export const jsonServerClient = axios.create({
  baseURL: '/json-api',
  headers: { 'Content-Type': 'application/json' },
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

export const isDemoToken = (): boolean =>
  localStorage.getItem('colocai_token') === 'demo_token'

// ─── Auth Service ─────────────────────────────────────────────────────────────

export const authService = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', { email, password })
    return data
  },

  register: async (name: string, email: string, password: string): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/auth/register', { name, email, password })
    return data
  },

  updateProfile: async (profileData: Record<string, unknown>): Promise<{ success: boolean }> => {
    if (isDemoToken()) return { success: true }
    const { data } = await apiClient.put<{ success: boolean }>('/auth/profile', profileData)
    return data
  },

  logout: (): void => {
    localStorage.removeItem('colocai_token')
    localStorage.removeItem('colocai_user')
    localStorage.removeItem('colocai_preferences')
  },
}

// ─── Match Service ────────────────────────────────────────────────────────────

export const matchService = {
  getMatches: async (mode: 'browse' | 'swipe' = 'browse', city?: string): Promise<MatchesResponse> => {
    if (isDemoToken()) {
      return { matches: [...MOCK_PROFILES] }
    }
    try {
      let url = `/matches?mode=${encodeURIComponent(mode)}`
      if (city) url += `&city=${encodeURIComponent(city)}`
      const { data } = await apiClient.get<MatchesResponse>(url)
      return data
    } catch {
      return { matches: MOCK_PROFILES }
    }
  },

  getMutualMatches: async (): Promise<MatchesResponse> => {
    if (isDemoToken()) {
      return { matches: getMatchedProfiles() }
    }
    const { data } = await apiClient.get<MatchesResponse>('/matches/mutual')
    return data
  },

  getUserProfile: async (userId: string): Promise<{ profile: Profile }> => {
    const { data } = await apiClient.get<{ profile: Profile }>(`/matches/user/${userId}`)
    return data
  },

  savePreferences: async (payload: Record<string, unknown>): Promise<{ success: boolean }> => {
    if (isDemoToken()) return { success: true }
    const body =
      'preferences' in payload ? payload : { preferences: payload }
    const { data } = await apiClient.post<{ success: boolean }>('/matches/preferences', body)
    return data
  },

  likeProfile: async (profileId: string): Promise<LikeResponse> => {
    if (isDemoToken()) {
      return { liked: true, match: Math.random() > 0.7 }
    }
    const { data } = await apiClient.post<LikeResponse>(`/matches/like/${profileId}`)
    return data
  },

  passProfile: async (profileId: string): Promise<{ passed: boolean }> => {
    if (isDemoToken()) return { passed: true }
    const { data } = await apiClient.post<{ passed: boolean }>(`/matches/pass/${profileId}`)
    return data
  },

  resetDeck: async (): Promise<{ success: boolean }> => {
    if (isDemoToken()) return { success: true }
    const { data } = await apiClient.post<{ success: boolean }>('/matches/reset-deck')
    return data
  },

  getPreferences: async (): Promise<Record<number, string>> => {
    if (isDemoToken()) return {}
    try {
      const { data } = await apiClient.get<{ preferences: Record<number, string> }>('/matches/preferences')
      return data.preferences || {}
    } catch {
      return {}
    }
  },
}

// ─── Message Service ──────────────────────────────────────────────────────────

export const messageService = {
  getConversations: async (): Promise<ConversationsResponse> => {
    const { data } = await apiClient.get<ConversationsResponse>('/messages/conversations')
    return data
  },

  getThread: async (userId: string): Promise<ThreadResponse> => {
    const { data } = await apiClient.get<ThreadResponse>(`/messages/with/${userId}`)
    return data
  },

  sendMessage: async (userId: string, text: string): Promise<SendMessageResponse> => {
    const { data } = await apiClient.post<SendMessageResponse>(`/messages/with/${userId}`, { text })
    return data
  },
}

// ─── JSON Server Service (demo mock data via json-server) ─────────────────────

export const jsonServerService = {
  getProfiles: async (): Promise<Profile[]> => {
    const { data } = await jsonServerClient.get<Profile[]>('/profiles')
    return data
  },

  getProfile: async (id: string): Promise<Profile> => {
    const { data } = await jsonServerClient.get<Profile>(`/profiles/${id}`)
    return data
  },
}

// ─── Admin Service ────────────────────────────────────────────────────────────

export interface AdminUser {
  _id: string
  name: string
  email: string
  role: 'user' | 'admin'
  verified: boolean
  onboardingDone: boolean
  age?: number
  city?: string
  job?: string
  budget?: string
  bio?: string
  avatar?: string
  photos?: string[]
  targetCities?: string[]
  createdAt: string
  updatedAt: string
  lastLogin?: string | null
}

export interface AdminStats {
  total: number
  verified: number
  admins: number
  onboarded: number
  recentWeek: number
  pendingReports: number
}

export interface AdminConversation {
  user1: { _id: string; name: string; email: string; avatar?: string }
  user2: { _id: string; name: string; email: string; avatar?: string }
  messagesCount: number
  lastMessage: { text: string; createdAt: string } | null
}

export interface AdminMessage {
  _id: string
  from: { _id: string; name: string; avatar?: string } | string
  to: string
  text: string
  createdAt: string
}

export const adminService = {
  getStats: async (): Promise<{ stats: AdminStats }> => {
    const { data } = await apiClient.get<{ stats: AdminStats }>('/admin/stats')
    return data
  },

  getUsers: async (): Promise<{ users: AdminUser[] }> => {
    const { data } = await apiClient.get<{ users: AdminUser[] }>('/admin/users')
    return data
  },

  getUser: async (id: string): Promise<{ user: AdminUser }> => {
    const { data } = await apiClient.get<{ user: AdminUser }>(`/admin/users/${id}`)
    return data
  },

  deleteUser: async (id: string): Promise<{ message: string }> => {
    const { data } = await apiClient.delete<{ message: string }>(`/admin/users/${id}`)
    return data
  },

  updateRole: async (id: string, role: 'user' | 'admin'): Promise<{ user: AdminUser; message: string }> => {
    const { data } = await apiClient.put<{ user: AdminUser; message: string }>(`/admin/users/${id}/role`, { role })
    return data
  },

  getReports: async (): Promise<{ reports: AdminReport[] }> => {
    const { data } = await apiClient.get<{ reports: AdminReport[] }>('/admin/reports')
    return data
  },

  updateReportStatus: async (id: string, status: 'reviewed' | 'dismissed'): Promise<{ report: AdminReport; message: string }> => {
    const { data } = await apiClient.put<{ report: AdminReport; message: string }>(`/admin/reports/${id}/status`, { status })
    return data
  },

  getConversations: async (): Promise<{ conversations: AdminConversation[] }> => {
    const { data } = await apiClient.get<{ conversations: AdminConversation[] }>('/admin/conversations')
    return data
  },

  getConversationMessages: async (id1: string, id2: string): Promise<{ messages: AdminMessage[] }> => {
    const { data } = await apiClient.get<{ messages: AdminMessage[] }>(`/admin/conversations/${id1}/${id2}`)
    return data
  },
}

// ─── Report Service ───────────────────────────────────────────────────────────────

export interface AdminReport {
  _id: string
  reporter: { _id: string; name: string; email: string; avatar?: string }
  reported: { _id: string; name: string; email: string; avatar?: string }
  category: string
  comment: string
  status: 'pending' | 'reviewed' | 'dismissed'
  createdAt: string
}

export const reportService = {
  sendReport: async (reportedUserId: string, category: string, comment: string): Promise<{ message: string }> => {
    const { data } = await apiClient.post<{ message: string }>('/reports', { reportedUserId, category, comment })
    return data
  },
}
