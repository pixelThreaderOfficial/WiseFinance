import { create } from 'zustand';

export interface ScoredChunkMatch {
  id: number;
  documentId: number;
  chunkIndex: number;
  chunkContent: string;
  tokenCount: number;
  documentTitle: string;
  documentSlug: string;
  tags: string[];
  score: number;
  matchReasons: string[];
}

export interface DocumentMatch {
  id: number;
  title: string;
  slug: string;
  score: number;
  tags: string[];
}

interface SearchStore {
  query: string;
  chunks: ScoredChunkMatch[];
  documents: DocumentMatch[];
  loading: boolean;
  error: string | null;

  setQuery: (q: string) => void;
  triggerSearch: (q: string) => Promise<void>;
  clearSearch: () => void;
}

const API_BASE = 'http://localhost:5000/api';

export const useSearchStore = create<SearchStore>((set) => ({
  query: '',
  chunks: [],
  documents: [],
  loading: false,
  error: null,

  setQuery: (q) => set({ query: q }),

  triggerSearch: async (q) => {
    if (!q || q.trim().length === 0) {
      set({ chunks: [], documents: [], query: q });
      return;
    }

    set({ loading: true, error: null, query: q });
    try {
      const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(q)}&limit=6`);
      if (!res.ok) throw new Error('Search retrieval pipeline failed.');
      const data = await res.json();
      set({ 
        chunks: data.chunks || [], 
        documents: data.documents || [], 
        loading: false 
      });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  clearSearch: () => set({ query: '', chunks: [], documents: [] }),
}));
