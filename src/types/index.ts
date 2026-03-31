import { Feature, FeatureCollection, Geometry } from 'geojson';

export type LayerSource = 'command' | 'import' | 'draw';

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  color: string; // hex
  geojson: Feature | FeatureCollection;
  createdAt: number;
  source: LayerSource;
}

export interface CommandHistoryEntry {
  input: string;
  result: string;
  timestamp: number;
  success: boolean;
}

export interface AppState {
  layers: Layer[];
  selectedLayerId: string | null;
  commandHistory: CommandHistoryEntry[];
  mapCenter: [number, number];
  mapZoom: number;
  
  // Actions
  addLayer: (layer: Layer) => void;
  removeLayer: (id: string) => void;
  updateLayer: (id: string, partial: Partial<Layer>) => void;
  setSelectedLayerId: (id: string | null) => void;
  addCommand: (entry: CommandHistoryEntry) => void;
  clearWorkspace: () => void;
  setMapState: (center: [number, number], zoom: number) => void;
}
