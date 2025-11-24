//block1 - Zustand-powered state container for conversation, caching, and UI flags
import { create } from 'zustand'
import { nanoid } from 'nanoid'
import type { BotState, Message } from '../types/conversation'

export interface ConversationStore {
  botState: BotState
  messages: Message[]
  premiumKeyProvided: boolean
  userApiKey: string | null
  selectedModel: string
  availableModels: { id: string; name: string; premium: boolean }[]
  enableCaching: boolean
  cachedResponses: Record<string, Message>
  setBotState: (state: BotState) => void
  addMessage: (payload: Omit<Message, 'id' | 'createdAt'> & { id?: string }) => void
  resetConversation: () => void
  setPremiumKeyProvided: (value: boolean) => void
  setUserApiKey: (key: string | null) => void
  setSelectedModel: (model: string) => void
  setEnableCaching: (value: boolean) => void
  cacheResponse: (hash: string, message: Message) => void
  updateMessage: (id: string, text: string) => void
  fetchAvailableModels: () => Promise<void>
}

const initialMessage: Message = {
  id: nanoid(),
  author: 'system',
  text:
    'Welcome to EchoForge AI. Tap the mic and I will answer exactly how Saksham Jain would, using the responses stored in memory.',
  createdAt: Date.now(),
}

export const useConversationStore = create<ConversationStore>((set) => ({
  botState: 'idle',
  messages: [initialMessage],
  premiumKeyProvided: false,
  userApiKey: null,
  selectedModel: 'openai/gpt-oss-20b:free',
  availableModels: [
    { id: 'google/gemini-2.0-flash-lite-preview-02-05:free', name: 'Gemini 2.0 Flash Lite (Free)', premium: false },
    { id: 'meta-llama/llama-3.3-70b-instruct:free', name: 'Llama 3.3 70B (Free)', premium: false },
    { id: 'deepseek/deepseek-r1:free', name: 'DeepSeek R1 (Free)', premium: false },
    { id: 'openai/gpt-4o', name: 'GPT-4o (Premium)', premium: true },
    { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet (Premium)', premium: true },
    { id: 'openai/gpt-4o', name: 'GPT-4o (Premium)', premium: true },
    { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet (Premium)', premium: true },
  ],
  enableCaching: true,
  cachedResponses: {},
  setBotState: (state) => set({ botState: state }),
  addMessage: (payload) =>
    set((current) => ({
      messages: [
        ...current.messages,
        {
          id: payload.id ?? nanoid(),
          createdAt: Date.now(),
          ...payload,
        },
      ],
    })),
  resetConversation: () =>
    set({
      botState: 'idle',
      messages: [initialMessage],
      cachedResponses: {},
    }),
  setPremiumKeyProvided: (value) => set({ premiumKeyProvided: value }),
  setUserApiKey: (key) => set({ userApiKey: key, premiumKeyProvided: !!key }),
  setSelectedModel: (model) => set({ selectedModel: model }),
  setEnableCaching: (value) => set({ enableCaching: value }),
  cacheResponse: (hash, message) =>
    set((current) => ({
      cachedResponses: {
        ...current.cachedResponses,
        [hash]: message,
      },
    })),
  updateMessage: (id, text) =>
    set((current) => ({
      messages: current.messages.map((message) =>
        message.id === id
          ? {
            ...message,
            text,
          }
          : message,
      ),
    })),
  fetchAvailableModels: async () => {
    try {
      const { fetchModels } = await import('../services/api');
      const freeModels = await fetchModels();

      const premiumModels = [
        { id: 'openai/gpt-4o', name: 'GPT-4o (Premium)', premium: true },
        { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet (Premium)', premium: true },
      ];

      set({ availableModels: [...freeModels, ...premiumModels] });
    } catch (error) {
      console.error('Failed to fetch models:', error);
    }
  },
}))
