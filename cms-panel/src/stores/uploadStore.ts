import { create } from 'zustand';

export interface Asset {
  id: number;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  uploadedAt: string;
}

interface UploadStore {
  assets: Asset[];
  loading: boolean;
  error: string | null;

  fetchAssets: () => Promise<void>;
  uploadFile: (file: File) => Promise<Asset>;
  deleteAsset: (id: number) => Promise<void>;
}

const API_BASE = 'http://localhost:5000/api';

export const useUploadStore = create<UploadStore>((set, get) => ({
  assets: [],
  loading: false,
  error: null,

  fetchAssets: async () => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API_BASE}/assets`);
      if (!res.ok) throw new Error('Failed to load asset uploads catalog.');
      const data = await res.json();
      set({ assets: data, loading: false });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  uploadFile: async (file: File) => {
    set({ loading: true, error: null });
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${API_BASE}/assets/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to upload asset.');
      }

      const data = await res.json();
      await get().fetchAssets();
      return data;
    } catch (e: any) {
      set({ error: e.message, loading: false });
      throw e;
    }
  },

  deleteAsset: async (id: number) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API_BASE}/assets/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete asset.');
      
      await get().fetchAssets();
    } catch (e: any) {
      set({ error: e.message, loading: false });
      throw e;
    }
  },
}));
