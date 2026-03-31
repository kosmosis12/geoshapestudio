import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AppState, Layer, CommandHistoryEntry } from '../types';

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      layers: [],
      selectedLayerId: null,
      commandHistory: [],
      mapCenter: [39.8283, -98.5795],
      mapZoom: 4,

      addLayer: (layer) =>
        set((state) => ({
          layers: [...state.layers, layer],
          selectedLayerId: layer.id,
        })),

      removeLayer: (id) =>
        set((state) => ({
          layers: state.layers.filter((l) => l.id !== id),
          selectedLayerId: state.selectedLayerId === id ? null : state.selectedLayerId,
        })),

      updateLayer: (id, partial) =>
        set((state) => ({
          layers: state.layers.map((l) => (l.id === id ? { ...l, ...partial } : l)),
        })),

      setSelectedLayerId: (id) =>
        set({ selectedLayerId: id }),

      addCommand: (entry) =>
        set((state) => ({
          commandHistory: [entry, ...state.commandHistory].slice(0, 50),
        })),

      clearWorkspace: () =>
        set({
          layers: [],
          selectedLayerId: null,
          commandHistory: [],
        }),

      setMapState: (center, zoom) =>
        set({ mapCenter: center, mapZoom: zoom }),
    }),
    {
      name: 'geoshape-studio-storage',
    }
  )
);
