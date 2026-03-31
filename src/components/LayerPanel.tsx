import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Eye, EyeOff, Trash2, Maximize2, Settings2, ChevronDown, ChevronRight, Layers } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function LayerPanel() {
  const { layers, selectedLayerId, removeLayer, updateLayer, setSelectedLayerId } = useAppStore();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId);

  const handlePropertyChange = (key: string, value: any) => {
    if (!selectedLayer) return;
    
    const newGeojson = JSON.parse(JSON.stringify(selectedLayer.geojson));
    if (newGeojson.type === 'Feature') {
      newGeojson.properties = { ...newGeojson.properties, [key]: value };
    } else if (newGeojson.type === 'FeatureCollection') {
      // For simplicity, update all features in the collection if it's a collection
      // or we could target a specific feature if we had a more granular selection.
      newGeojson.features.forEach((f: any) => {
        f.properties = { ...f.properties, [key]: value };
      });
    }
    
    updateLayer(selectedLayer.id, { geojson: newGeojson });
  };

  const properties = selectedLayer?.geojson?.type === 'Feature' 
    ? selectedLayer.geojson.properties 
    : (selectedLayer?.geojson?.type === 'FeatureCollection' && selectedLayer.geojson.features?.length > 0)
      ? selectedLayer.geojson.features[0].properties
      : {};

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-slate-200 shrink-0">
        <h2 className="text-sm font-bold text-slate-800 uppercase tracking-widest">Layers</h2>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {layers.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-slate-400">
            <Layers className="mb-2 opacity-20" size={32} />
            <p className="text-xs">No layers yet</p>
          </div>
        ) : (
          layers.map((layer) => (
            <div 
              key={layer.id}
              className={cn(
                "group rounded-md border transition-all",
                selectedLayerId === layer.id 
                  ? "border-blue-200 bg-blue-50/50" 
                  : "border-transparent hover:bg-slate-50"
              )}
            >
              <div className="flex items-center gap-2 p-2">
                <button 
                  onClick={() => updateLayer(layer.id, { visible: !layer.visible })}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {layer.visible ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
                
                <div 
                  className="w-3 h-3 rounded-full shrink-0" 
                  style={{ backgroundColor: layer.color }}
                />
                
                <button
                  onClick={() => setSelectedLayerId(layer.id)}
                  className="flex-1 text-left text-xs font-medium truncate text-slate-700"
                >
                  {layer.name}
                </button>
                
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => removeLayer(layer.id)}
                    className="p-1 text-slate-400 hover:text-red-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {selectedLayer && (
        <div className="h-1/2 border-t border-slate-200 bg-slate-50/50 flex flex-col overflow-hidden shrink-0">
          <div className="p-3 border-b border-slate-200 flex items-center justify-between bg-white">
            <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Properties</h3>
            <div className="flex items-center gap-2">
              <input 
                type="color" 
                value={selectedLayer.color}
                onChange={(e) => updateLayer(selectedLayer.id, { color: e.target.value })}
                className="w-5 h-5 rounded cursor-pointer border-none p-0 bg-transparent"
              />
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-3">
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Layer Name</label>
                <input 
                  type="text"
                  value={selectedLayer.name}
                  onChange={(e) => updateLayer(selectedLayer.id, { name: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Feature Attributes</label>
                {properties && typeof properties === 'object' && Object.keys(properties).length > 0 ? (
                  Object.entries(properties).map(([key, value]) => (
                    <div key={key} className="grid grid-cols-2 gap-2 items-center">
                      <span className="text-[11px] text-slate-500 truncate">{key}</span>
                      <input 
                        type="text"
                        value={String(value)}
                        onChange={(e) => handlePropertyChange(key, e.target.value)}
                        className="px-2 py-1 text-[11px] bg-white border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  ))
                ) : (
                  <p className="text-[11px] text-slate-400 italic">No attributes found</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
