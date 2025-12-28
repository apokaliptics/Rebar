import { Upload, Download, Sparkles, Lock, Unlock, Info, Loader2 } from 'lucide-react';

interface TopBarProps {
  enabledCount: number;
  freezeStructure: boolean;
  onImport: () => void;
  onExport: () => void;
  onAnalyze: () => void;
  onToggleFreezeStructure: () => void;
  onShowSessionSummary: () => void;
  structuralChanges: number;
  dataExtractions: number;
  unresolvedSuggestions: number;
  isAnalyzing?: boolean;
  detectedDomain?: string;
}

export function TopBar({ 
  enabledCount, 
  freezeStructure,
  onImport, 
  onExport,
  onAnalyze,
  onToggleFreezeStructure,
  onShowSessionSummary,
  structuralChanges,
  dataExtractions,
  unresolvedSuggestions,
  isAnalyzing = false,
  detectedDomain = 'default',
}: TopBarProps) {
  return (
    <header className="bg-stone-800 text-stone-100 px-6 py-3 border-b border-stone-700 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <div>
          <h1 className="text-xl">Rebar</h1>
          <p className="text-xs text-stone-400 mt-0.5">by The Brick Wall</p>
        </div>
        
        <div className="h-8 w-px bg-stone-600"></div>
        
        <button
          onClick={onAnalyze}
          disabled={isAnalyzing}
          className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 border border-emerald-500 transition-colors text-sm disabled:opacity-50"
          title="Run ML analysis to detect structure and propose transformations"
        >
          {isAnalyzing ? (
            <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
          ) : (
            <Sparkles className="w-4 h-4" strokeWidth={1.5} />
          )}
          <span>{isAnalyzing ? 'Analyzing...' : 'Analyze'}</span>
        </button>

        {detectedDomain !== 'default' && (
          <span className="text-xs px-2 py-1 bg-stone-700 border border-stone-600 rounded text-stone-300">
            Domain: {detectedDomain}
          </span>
        )}
        
        
        <button
          onClick={onToggleFreezeStructure}
          className={`flex items-center gap-2 px-3 py-1.5 border transition-colors text-sm ${
            freezeStructure
              ? 'bg-blue-900 border-blue-700 text-blue-100'
              : 'bg-stone-700 hover:bg-stone-600 border-stone-600'
          }`}
          title={freezeStructure ? "Structure frozen - only data operations allowed" : "Click to freeze structure"}
        >
          {freezeStructure ? (
            <>
              <Lock className="w-4 h-4" strokeWidth={1.5} />
              <span>Structure Frozen</span>
            </>
          ) : (
            <>
              <Unlock className="w-4 h-4" strokeWidth={1.5} />
              <span>Freeze Structure</span>
            </>
          )}
        </button>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onShowSessionSummary}
          className="relative flex items-center gap-2 px-3 py-1.5 bg-stone-700 hover:bg-stone-600 border border-stone-600 transition-colors text-sm group"
          title="View session summary"
        >
          <Info className="w-4 h-4" strokeWidth={1.5} />
          <span>Session</span>
          
          <div className="hidden group-hover:block absolute top-full right-0 mt-2 bg-stone-900 border border-stone-700 rounded shadow-lg p-3 text-xs whitespace-nowrap z-10">
            <div className="space-y-1">
              <div className="flex justify-between gap-6">
                <span className="text-stone-400">Structural changes:</span>
                <span className="text-stone-100">{structuralChanges}</span>
              </div>
              <div className="flex justify-between gap-6">
                <span className="text-stone-400">Data extractions:</span>
                <span className="text-stone-100">{dataExtractions}</span>
              </div>
              <div className="flex justify-between gap-6">
                <span className="text-stone-400">Unresolved:</span>
                <span className="text-stone-100">{unresolvedSuggestions}</span>
              </div>
            </div>
          </div>
        </button>
        
        <div className="h-8 w-px bg-stone-600"></div>
        
        <div className="text-sm text-stone-300">
          <span className="text-stone-400">Active:</span>{' '}
          <span className="text-stone-100">{enabledCount}</span>
        </div>

        <button
          onClick={onImport}
          className="flex items-center gap-2 px-3 py-1.5 bg-stone-700 hover:bg-stone-600 border border-stone-600 transition-colors text-sm"
        >
          <Upload className="w-4 h-4" strokeWidth={1.5} />
          <span>Import</span>
        </button>

        <button
          onClick={onExport}
          className="flex items-center gap-2 px-3 py-1.5 bg-stone-100 text-stone-900 hover:bg-white transition-colors text-sm"
        >
          <Download className="w-4 h-4" strokeWidth={1.5} />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
}