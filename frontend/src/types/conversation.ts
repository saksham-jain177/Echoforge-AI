//block1 - Domain models for conversation state
export type BotState = 'idle' | 'listening' | 'processing' | 'speaking'

export type Author = 'user' | 'bot' | 'system'

export interface Message {
  id: string
  author: Author
  text: string
  createdAt: number
  placeholderTag?: string
  cached?: boolean
}

export interface InterviewSettings {
  selectedModel: string
  enableCaching: boolean
  premiumKeyProvided: boolean
}
