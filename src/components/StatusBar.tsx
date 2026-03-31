import React, { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { MousePointer2, Layers, Globe } from 'lucide-react';

export default function StatusBar() {
  const [coords, setCoords] = useState<[number, number]>([0, 0]);
  const layers = useAppStore((state) => state.layers);
  
  useEffect(() => {
    const handleMouseMove = (e: any) => {
      setCoords(e.detail);
    };
    window.addEventListener('map-mousemove', handleMouseMove);
    return () => window.removeEventListener('map-mousemove', handleMouseMove);
  }, []);

  const featureCount = layers.reduce((acc, layer) => {
    if (layer.geojson.type === 'FeatureCollection') {
      return acc + (layer.geojson.features?.length || 0);
    }
    return acc + 1;
  }, 0);

  return (
    <div className="h-full flex items-center justify-between px-4 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-1.5">
          <MousePointer2 size={12} />
          <span>Lat: {Array.isArray(coords) && coords.length >= 2 ? coords[0].toFixed(5) : '0.00000'}</span>
          <span className="mx-1 opacity-30">|</span>
          <span>Lon: {Array.isArray(coords) && coords.length >= 2 ? coords[1].toFixed(5) : '0.00000'}</span>
        </div>
        
        <div className="flex items-center gap-1.5">
          <Globe size={12} />
          <span>CRS: EPSG:4326 (WGS84)</span>
        </div>
      </div>
      
      <div className="flex items-center gap-1.5">
        <Layers size={12} />
        <span>{layers.length} Layers</span>
        <span className="mx-1 opacity-30">|</span>
        <span>{featureCount} Features</span>
      </div>
    </div>
  );
}
