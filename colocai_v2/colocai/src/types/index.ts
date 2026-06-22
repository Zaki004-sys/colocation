// ─── Core Domain Types ────────────────────────────────────────────────────────

export interface ProfileDetails {
  cleanliness?: string
  noise?: string
  smoking?: string
  animals?: string
  guests?: string
  schedule?: string
  duration?: string
  cooking?: string
}

export interface Profile {
  id: string
  name: string
  age?: number
  score: number
  avatar: string
  photos?: string[]
  city: string
  budget: string
  job: string
  bio: string
  tags: string[]
  details?: ProfileDetails
  hobbies?: string[]
  verified: boolean
  lastActive: string
  hasMatch: boolean
  targetCities?: string[]   // Villes où l'utilisateur cherche une colocation
}

export interface User {
  id: string
  name: string
  email: string
  role?: 'user' | 'admin'
  onboardingDone?: boolean
  age?: number
  bio?: string
  photos?: string[]
  avatar?: string
  city?: string
  budget?: string
  job?: string
  verified?: boolean
  targetCities?: string[]   // Villes où l'utilisateur cherche une colocation
}

// ─── Message / Chat Types ─────────────────────────────────────────────────────

export interface Message {
  id: number | string
  from: 'me' | 'them'
  text: string
  time: string
}

export interface LastMessage {
  text: string
  time: string
  unread: number
}

export interface Conversation extends Profile {
  lastMessage: LastMessage
}

// ─── Auth Types ───────────────────────────────────────────────────────────────

export interface AuthState {
  user: User | null
  token: string | null
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface AuthResponse {
  token: string
  user: User
}

export interface MatchesResponse {
  matches: Profile[]
}

export interface LikeResponse {
  liked: boolean
  match: boolean
}

export interface ConversationsResponse {
  conversations: Conversation[]
}

export interface ThreadResponse {
  profile: Profile
  messages: Message[]
}

export interface SendMessageResponse {
  message: Message
}
