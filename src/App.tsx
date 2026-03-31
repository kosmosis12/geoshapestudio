import React, { useState, useEffect, useRef } from 'react';
import { Toaster, toast } from 'react-hot-toast';
import CommandPanel from './components/CommandPanel';
import MapCanvas from './components/MapCanvas';
import LayerPanel from './components/LayerPanel';
import StatusBar from './components/StatusBar';
import ExportMenu from './components/ExportMenu';
import { useAppStore } from './store/useAppStore';
import { FileUp, Trash2, Upload } from 'lucide-react';
import { importFile } from './lib/fileImporter';

export default function App() {
  const { clearWorkspace, addLayer } = useAppStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    
    for (const file of Array.from(files) as File[]) {
      try {
        const layer = await importFile(file);
        addLayer(layer);
        toast.success(`Imported ${file.name}`);
      } catch (error: any) {
        toast.error(`Error importing ${file.name}: ${error.message}`);
      }
    }
    // Reset input
    e.target.value = '';
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 font-sans text-slate-900">
      <Toaster position="top-center" />
      
      {/* Header */}
      <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-4 shrink-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-bold">G</div>
          <h1 className="text-lg font-semibold tracking-tight">GeoShape Studio</h1>
        </div>
        
        <div className="flex items-center gap-2">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            multiple 
            className="hidden" 
            accept=".geojson,.json,.zip,.csv,.shp"
          />
          <button 
            onClick={handleImportClick}
            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
          >
            <Upload size={16} />
            <span>Import</span>
          </button>
          
          <div className="h-6 w-px bg-slate-200 mx-1" />
          
          <button 
            onClick={() => {
              clearWorkspace();
              toast.success('Workspace cleared');
            }}
            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
          >
            <Trash2 size={16} />
            <span>Clear</span>
          </button>
          
          <div className="h-6 w-px bg-slate-200 mx-1" />
          
          <ExportMenu />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 overflow-hidden">
        {/* Left Panel: Command */}
        <aside className="w-[320px] border-r border-slate-200 bg-white flex flex-col shrink-0">
          <CommandPanel />
        </aside>

        {/* Center: Map */}
        <section className="flex-1 relative bg-slate-100">
          <MapCanvas />
        </section>

        {/* Right Panel: Layers */}
        <aside className="w-[280px] border-l border-slate-200 bg-white flex flex-col shrink-0">
          <LayerPanel />
        </aside>
      </main>

      {/* Footer: Status Bar */}
      <footer className="h-8 bg-white border-t border-slate-200 shrink-0 z-50">
        <StatusBar />
      </footer>
    </div>
  );
}
