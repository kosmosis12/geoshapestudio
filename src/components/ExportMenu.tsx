import React, { useState, useRef, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Download, ChevronDown, FileJson, Archive, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { exportToGeoJSON, exportToShapefile, exportToCSV } from '../lib/fileExporter';
import { toast } from 'react-hot-toast';

export default function ExportMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { layers, selectedLayerId } = useAppStore();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExport = async (format: 'geojson' | 'shp' | 'csv', selectedOnly: boolean = false) => {
    if (layers.length === 0) {
      toast.error('No layers to export');
      return;
    }

    try {
      if (format === 'geojson') {
        exportToGeoJSON(layers, selectedOnly ? selectedLayerId : null);
        toast.success(`Exported ${selectedOnly ? 'selected layer' : 'all layers'} as GeoJSON`);
      } else if (format === 'shp') {
        await exportToShapefile(layers);
        toast.success('Exported all layers as Shapefile (.zip)');
      } else if (format === 'csv') {
        const selectedLayer = layers.find(l => l.id === selectedLayerId);
        if (!selectedLayer) {
          toast.error('Please select a layer to export as CSV');
          return;
        }
        exportToCSV(selectedLayer);
        toast.success(`Exported ${selectedLayer.name} as CSV`);
      }
    } catch (error: any) {
      toast.error(`Export failed: ${error.message}`);
    }
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-1.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700 transition-colors shadow-sm"
      >
        <Download size={16} />
        <span>Export</span>
        <ChevronDown size={14} className={isOpen ? "rotate-180 transition-transform" : "transition-transform"} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-lg shadow-xl z-[100] overflow-hidden">
          <div className="p-2 space-y-1">
            <button
              onClick={() => handleExport('geojson')}
              className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-md transition-colors"
            >
              <FileJson size={16} className="text-amber-500" />
              <div className="text-left">
                <p>GeoJSON (.geojson)</p>
                <p className="text-[10px] text-slate-400 font-normal">All layers in one file</p>
              </div>
            </button>
            
            <button
              onClick={() => handleExport('geojson', true)}
              disabled={!selectedLayerId}
              className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileJson size={16} className="text-amber-500" />
              <div className="text-left">
                <p>GeoJSON (Selected Layer)</p>
                <p className="text-[10px] text-slate-400 font-normal">Export only the active layer</p>
              </div>
            </button>

            <div className="h-px bg-slate-100 my-1" />

            <button
              onClick={() => handleExport('shp')}
              className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-md transition-colors"
            >
              <Archive size={16} className="text-blue-500" />
              <div className="text-left">
                <p>Shapefile (.zip)</p>
                <p className="text-[10px] text-slate-400 font-normal">Standard GIS format</p>
              </div>
            </button>

            <button
              onClick={() => handleExport('csv')}
              disabled={!selectedLayerId}
              className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileSpreadsheet size={16} className="text-green-500" />
              <div className="text-left">
                <p>CSV (Points Only)</p>
                <p className="text-[10px] text-slate-400 font-normal">Export point data as table</p>
              </div>
            </button>
          </div>
          
          <div className="bg-slate-50 p-2 border-t border-slate-100">
            <div className="flex items-center gap-2 text-[10px] text-slate-400 px-2">
              <CheckCircle2 size={12} className="text-green-500" />
              <span>WGS84 (EPSG:4326) Projection</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
