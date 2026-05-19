import { create } from 'zustand';

export interface DocumentNode {
  id: number;
  title: string;
  slug: string;
  content: string;
  summary: string;
  parentId: number | null;
  createdAt: string;
  updatedAt: string;
  isPublished: number;
  coverImage: string | null;
  metadataJson: string | null;
  children?: DocumentNode[];
}

export interface Tag {
  id: number;
  name: string;
  slug: string;
}

export interface DocumentWithTags extends DocumentNode {
  tags: Tag[];
}

interface DocumentStore {
  documents: DocumentNode[];
  flatDocuments: DocumentNode[];
  activeDocument: DocumentWithTags | null;
  loading: boolean;
  error: string | null;
  
  // Actions
  fetchDocuments: () => Promise<void>;
  fetchDocumentById: (id: number | string) => Promise<void>;
  createDocument: (payload: Partial<Omit<DocumentWithTags, 'tags'>> & { tags?: string[] }) => Promise<DocumentNode>;
  updateDocument: (id: number, payload: Partial<Omit<DocumentWithTags, 'tags'>> & { tags?: string[] }) => Promise<DocumentNode>;
  deleteDocument: (id: number) => Promise<void>;
  setActiveDocument: (doc: DocumentWithTags | null) => void;
}

const API_BASE = 'http://localhost:5000/api';

export const useDocumentStore = create<DocumentStore>((set, get) => ({
  documents: [],
  flatDocuments: [],
  activeDocument: null,
  loading: false,
  error: null,

  fetchDocuments: async () => {
    set({ loading: true, error: null });
    try {
      // 1. Fetch tree
      const resTree = await fetch(`${API_BASE}/documents`);
      const tree = await resTree.json();
      
      // 2. Fetch flat
      const resFlat = await fetch(`${API_BASE}/documents/flat`);
      const flat = await resFlat.json();
      
      set({ documents: tree, flatDocuments: flat, loading: false });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  fetchDocumentById: async (id) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API_BASE}/documents/${id}`);
      if (!res.ok) throw new Error('Failed to retrieve document.');
      const data = await res.json();
      set({ activeDocument: data, loading: false });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  createDocument: async (payload) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API_BASE}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to create document.');
      const data = await res.json();
      
      // Refresh documents
      await get().fetchDocuments();
      return data;
    } catch (e: any) {
      set({ error: e.message, loading: false });
      throw e;
    }
  },

  updateDocument: async (id, payload) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API_BASE}/documents/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to update document.');
      const data = await res.json();
      
      // Refresh documents and update active
      await get().fetchDocuments();
      if (get().activeDocument?.id === id) {
        await get().fetchDocumentById(id);
      }
      return data;
    } catch (e: any) {
      set({ error: e.message, loading: false });
      throw e;
    }
  },

  deleteDocument: async (id) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API_BASE}/documents/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete document.');
      
      set({ activeDocument: null });
      await get().fetchDocuments();
    } catch (e: any) {
      set({ error: e.message, loading: false });
      throw e;
    }
  },

  setActiveDocument: (doc) => {
    set({ activeDocument: doc });
  },
}));
