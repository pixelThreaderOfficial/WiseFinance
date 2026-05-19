import { create } from 'zustand';

export interface ChatSession {
  id: number;
  title: string;
  createdAt: string;
}

export interface Citation {
  id: number;
  documentId: number;
  title: string;
  slug: string;
  chunkIndex: number;
  preview: string;
}

export interface ChatMessage {
  id: number;
  sessionId: number;
  role: 'user' | 'assistant';
  content: string;
  referencesJson?: string | null;
  createdAt: string;
  // Parsed citations
  citations?: Citation[];
}

interface AiStore {
  sessions: ChatSession[];
  activeSessionId: number | null;
  messages: ChatMessage[];
  models: string[];
  streamingMessageContent: string;
  streamingCitations: Citation[];
  loading: boolean;
  streaming: boolean;
  error: string | null;

  // Actions
  fetchSessions: () => Promise<void>;
  createSession: (title?: string) => Promise<ChatSession>;
  deleteSession: (id: number) => Promise<void>;
  setActiveSessionId: (id: number | null) => void;
  fetchMessages: (sessionId: number) => Promise<void>;
  fetchModels: () => Promise<void>;
  sendMessage: (sessionId: number, content: string, activeDocumentId?: number | null) => Promise<void>;
}

const API_BASE = 'http://localhost:5000/api';

export const useAiStore = create<AiStore>((set, get) => ({
  sessions: [],
  activeSessionId: null,
  messages: [],
  models: [],
  streamingMessageContent: '',
  streamingCitations: [],
  loading: false,
  streaming: false,
  error: null,

  fetchSessions: async () => {
    try {
      const res = await fetch(`${API_BASE}/chat/sessions`);
      if (!res.ok) throw new Error('Failed to load chat sessions.');
      const data = await res.json();
      set({ sessions: data });
      if (data.length > 0 && !get().activeSessionId) {
        set({ activeSessionId: data[0].id });
        get().fetchMessages(data[0].id);
      }
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  createSession: async (title) => {
    try {
      const res = await fetch(`${API_BASE}/chat/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (!res.ok) throw new Error('Failed to create new session.');
      const session = await res.json();
      await get().fetchSessions();
      set({ activeSessionId: session.id, messages: [] });
      return session;
    } catch (e: any) {
      set({ error: e.message });
      throw e;
    }
  },

  deleteSession: async (id) => {
    try {
      const res = await fetch(`${API_BASE}/chat/sessions/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete session.');
      
      const nextSessions = get().sessions.filter((s) => s.id !== id);
      set({ 
        sessions: nextSessions, 
        activeSessionId: nextSessions.length > 0 ? nextSessions[0].id : null 
      });
      
      if (get().activeSessionId) {
        await get().fetchMessages(get().activeSessionId!);
      } else {
        set({ messages: [] });
      }
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  setActiveSessionId: (id) => {
    set({ activeSessionId: id });
    if (id) get().fetchMessages(id);
  },

  fetchMessages: async (sessionId) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API_BASE}/chat/sessions/${sessionId}/messages`);
      if (!res.ok) throw new Error('Failed to load messages.');
      const data = (await res.json()) as ChatMessage[];
      
      const parsed = data.map((msg) => ({
        ...msg,
        citations: msg.referencesJson ? JSON.parse(msg.referencesJson) : [],
      }));

      set({ messages: parsed, loading: false });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  fetchModels: async () => {
    try {
      const res = await fetch(`${API_BASE}/chat/models`);
      if (!res.ok) throw new Error('Failed to get models.');
      const data = await res.json();
      set({ models: data.models });
    } catch (e: any) {
      console.warn('Could not load models list from server.');
    }
  },

  sendMessage: async (sessionId, content, activeDocumentId) => {
    set({ streaming: true, streamingMessageContent: '', streamingCitations: [], error: null });

    // Append User Message to local state immediately
    const userMsg: ChatMessage = {
      id: Date.now(), // Temp ID
      sessionId,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
      citations: [],
    };
    set((state) => ({ messages: [...state.messages, userMsg] }));

    try {
      const response = await fetch(`${API_BASE}/chat/sessions/${sessionId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, activeDocumentId }),
      });

      if (!response.ok) {
        throw new Error('Message request failed.');
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No body reader.');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          
          try {
            const parsed = JSON.parse(line);
            
            if (parsed.type === 'chunk') {
              set((state) => ({
                streamingMessageContent: state.streamingMessageContent + parsed.content,
              }));
            } else if (parsed.type === 'done') {
              // Finalizing streaming message
              const assistantMsg: ChatMessage = {
                id: parsed.messageId,
                sessionId,
                role: 'assistant',
                content: get().streamingMessageContent,
                createdAt: new Date().toISOString(),
                citations: parsed.references || [],
              };

              set((state) => ({
                messages: [...state.messages, assistantMsg],
                streamingMessageContent: '',
                streamingCitations: [],
                streaming: false,
              }));
              
              // Refetch to guarantee synced DB IDs and content
              await get().fetchMessages(sessionId);
              return;
            } else if (parsed.type === 'error') {
              throw new Error(parsed.error);
            }
          } catch (err: any) {
            console.error('Failed to parse chat SSE line:', err);
          }
        }
      }
    } catch (e: any) {
      set({ error: e.message, streaming: false });
    }
  },
}));
