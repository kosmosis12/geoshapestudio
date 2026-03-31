import React, { useState, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';
import { parseCommand } from '../lib/commandParser';
import { Send, History, Upload, Info, ChevronDown, ChevronRight, CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useDropzone } from 'react-dropzone';
import { importFile } from '../lib/fileImporter';

export default function CommandPanel() {
  const [input, setInput] = useState('');
  const [isExamplesOpen, setIsExamplesOpen] = useState(false);
  const { layers, addLayer, removeLayer, updateLayer, setSelectedLayerId, addCommand, commandHistory } = useAppStore();

  const handleCommand = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim()) return;

    const result = await parseCommand(input, layers);
    
    if (result.success) {
      if (result.layer) {
        addLayer(result.layer);
      } else if (result.action === 'delete' && result.targetId) {
        removeLayer(result.targetId);
      } else if (result.action === 'rename' && result.targetId && result.newName) {
        updateLayer(result.targetId, { name: result.newName });
      } else if (result.action === 'zoom' && result.targetId) {
        setSelectedLayerId(result.targetId);
      }
      
      addCommand({
        input,
        result: result.message,
        timestamp: Date.now(),
        success: true,
      });
      setInput('');
      toast.success(result.message);
    } else {
      addCommand({
        input,
        result: result.message,
        timestamp: Date.now(),
        success: false,
      });
      toast.error(result.message);
    }
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    for (const file of acceptedFiles) {
      try {
        const layer = await importFile(file);
        addLayer(layer);
        toast.success(`Imported ${file.name}`);
      } catch (error: any) {
        toast.error(`Error importing ${file.name}: ${error.message}`);
      }
    }
  }, [addLayer]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: {
      'application/geo+json': ['.geojson', '.json'],
      'application/zip': ['.zip'],
      'text/csv': ['.csv'],
      'application/octet-stream': ['.shp']
    }
  } as any);

  const examples = [
    "create point at 34.05, -118.24",
    "create point at Los Angeles",
    "create circle at 34.05, -118.24 radius 5 miles",
    "create rectangle from 34.0,-118.5 to 34.1,-118.2",
    "buffer point-1 by 2 km",
    "simplify layer-1 tolerance 0.01",
    "zoom to layer-1"
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Input Area */}
      <div className="p-4 border-b border-slate-200 shrink-0">
        <form onSubmit={handleCommand} className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Enter command..."
            className="w-full pl-3 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-blue-600 transition-colors"
          >
            <Send size={16} />
          </button>
        </form>
      </div>

      {/* History & Examples */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Examples Section */}
        <div className="space-y-2">
          <button
            onClick={() => setIsExamplesOpen(!isExamplesOpen)}
            className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors"
          >
            {isExamplesOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            <span>Examples</span>
          </button>
          
          {isExamplesOpen && (
            <div className="grid gap-1.5 pl-4">
              {examples.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => setInput(ex)}
                  className="text-left text-[11px] text-slate-500 hover:text-blue-600 hover:underline transition-colors"
                >
                  {ex}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* History Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            <div className="flex items-center gap-2">
              <History size={12} />
              <span>Command History</span>
            </div>
            <button 
              onClick={() => useAppStore.setState({ commandHistory: [] })}
              className="hover:text-red-500 transition-colors"
            >
              Clear
            </button>
          </div>
          
          <div className="space-y-3">
            {commandHistory.length === 0 ? (
              <p className="text-[11px] text-slate-400 italic">No history yet</p>
            ) : (
              commandHistory.map((entry, i) => (
                <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] font-medium text-slate-700 leading-tight">
                      {entry.input}
                    </p>
                    {entry.success ? (
                      <CheckCircle2 size={12} className="text-green-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle size={12} className="text-red-500 shrink-0 mt-0.5" />
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 truncate">
                    {entry.result}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Upload Area */}
      <div className="p-4 border-t border-slate-200 shrink-0">
        <div 
          {...getRootProps()} 
          className={cn(
            "border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all",
            isDragActive ? "border-blue-500 bg-blue-50" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
          )}
        >
          <input {...getInputProps()} />
          <Upload className={cn("mb-2", isDragActive ? "text-blue-500" : "text-slate-400")} size={24} />
          <p className="text-[11px] font-medium text-slate-600">
            {isDragActive ? "Drop files here" : "Import .shp, .geojson, .csv"}
          </p>
          <p className="text-[10px] text-slate-400 mt-1">or click to browse</p>
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
