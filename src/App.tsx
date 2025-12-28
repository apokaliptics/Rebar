import { useState, useRef, useCallback, useEffect } from 'react';
import { Resizable } from 're-resizable';
import { TopBar } from './components/TopBar';
import { StructureMap } from './components/StructureMap';
import { BeforeAfterView } from './components/BeforeAfterView';
import { TransformationQueue } from './components/TransformationQueue';
import { TypographySuitability } from './components/TypographySuitability';
import { AnalysisModal } from './components/AnalysisModal';
import { analyzeDocument, detectDomain } from './ml';

export interface StructureNode {
  id: string;
  type: string;
  label: string;
  start: number;
  end: number;
  children?: StructureNode[];
}

export interface Section {
  id: string;
  title: string;
  start: number;
  end: number;
}

export interface Transformation {
  id: string;
  title: string;
  changeDescription: string;
  reason: string;
  nodeId: string;
  type: 'structure' | 'format' | 'extraction';
  enabled: boolean;
  confidence: 'high' | 'medium' | 'ambiguous';
  scope: 'document' | 'section' | 'selection';
  apply: (content: string) => string;
}

const SAMPLE_CONTENT = `Project Status Report - Q4 2025

Executive Summary
The project has achieved significant milestones in December 2025. Budget utilization stands at 87% with timeline adherence at 95%. (1) Core infrastructure deployed (2) Security audit completed (3) User testing initiated across three regions.

Timeline Review
Phase 1 completion: 2025-12-15 14:30:00
Phase 2 start: 2025-12-20 09:00:00
Expected delivery: 2026-01-31

Budget Analysis
Total allocated: $450,000.00
Current spend: $391,500.00
Remaining: $58,500.00

Next Steps
The team will focus on optimization and documentation. Performance benchmarks must be established. Stakeholder review scheduled for January 15th.`;

function App() {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [documentContent, setDocumentContent] = useState(SAMPLE_CONTENT);
  const [leftWidth, setLeftWidth] = useState(240);
  const [rightWidth, setRightWidth] = useState(320);
  const [freezeStructure, setFreezeStructure] = useState(false);
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [detectedDomain, setDetectedDomain] = useState<string>('default');
  const [structureTree, setStructureTree] = useState<StructureNode[]>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<number | null>(null);

  const [transformations, setTransformations] = useState<Transformation[]>([]);

  // ML-powered document analysis
  const runMLAnalysis = useCallback((content: string) => {
    setIsAnalyzing(true);
    
    // Detect domain first
    const domain = detectDomain(content);
    setDetectedDomain(domain);
    
    // Run ML analysis
    const result = analyzeDocument(content, domain);
    
    // Update structure tree from ML detection
    setStructureTree(result.detectedStructure);
    
    // Add ML-generated transformations
    setTransformations(result.transformations);
    
    setIsAnalyzing(false);
  }, []);

  // Handle content changes coming from editors/imports and avoid stale structure indices
  const handleContentChange = useCallback((newContent: string) => {
    setDocumentContent(newContent);

    // If we had previous structure information, clear it to avoid index desync
    if (structureTree.length > 0) {
      setStructureTree([]);
    }

    // Debounce re-analysis to avoid thrashing while the user types
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = window.setTimeout(() => {
      runMLAnalysis(newContent);
    }, 800) as unknown as number;
  }, [runMLAnalysis, structureTree.length]);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  // Run initial analysis on mount and when content changes significantly
  const handleAnalyze = useCallback(() => {
    runMLAnalysis(documentContent);
  }, [documentContent, runMLAnalysis]);

  // Default structure tree if no analysis has been run
  const currentStructureTree: StructureNode[] = structureTree.length > 0 ? structureTree : [
    {
      id: 'doc',
      type: 'Document',
      label: 'Document (click Analyze to detect structure)',
      start: 0,
      end: documentContent.length,
    },
  ];

  const applyTransformations = (content: string): string => {
    let result = content;
    transformations
      .filter(t => t.enabled)
      .forEach(t => {
        result = t.apply(result);
      });
    return result;
  };

  const transformedContent = applyTransformations(documentContent);
  const enabledCount = transformations.filter(t => t.enabled).length;

  const toggleTransformation = (id: string) => {
    setTransformations(prev =>
      prev.map(t => (t.id === id ? { ...t, enabled: !t.enabled } : t))
    );
  };

  const reorderTransformations = (startIndex: number, endIndex: number) => {
    setTransformations(prev => {
      const result = Array.from(prev);
      const [removed] = result.splice(startIndex, 1);
      result.splice(endIndex, 0, removed);
      return result;
    });
  };

  const updateTransformationScope = (id: string, scope: Transformation['scope']) => {
    setTransformations(prev =>
      prev.map(t => (t.id === id ? { ...t, scope } : t))
    );
  };

  const handleImport = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      // Use content change handler to keep consistency and debounce behavior
      handleContentChange(text);
      // Run immediate analysis for imported files
      runMLAnalysis(text);
    };
    reader.readAsText(file);
  };

  const handleExport = () => {
    const content = transformedContent;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rebar-transformed.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleAcceptTransformations = (newTransformations: Transformation[]) => {
    setTransformations(prev => [...prev, ...newTransformations]);
  };

  // Derive sections from structure tree
  const sections: Section[] = currentStructureTree[0]?.children?.filter(
    node => node.type === 'Section'
  ).map(node => ({
    id: node.id,
    title: node.label,
    start: node.start,
    end: node.end,
  })) || [];

  // Calculate session summary stats
  const structuralChanges = transformations.filter(t => t.enabled && t.type === 'structure').length;
  const dataExtractions = transformations.filter(t => t.enabled && t.type === 'extraction').length;
  const unresolvedSuggestions = transformations.filter(t => !t.enabled && t.confidence === 'ambiguous').length;

  return (
    <div className="flex flex-col h-screen bg-stone-50">
      <TopBar 
        enabledCount={enabledCount}
        freezeStructure={freezeStructure}
        onImport={handleImport}
        onExport={handleExport}
        onAnalyze={handleAnalyze}
        onToggleFreezeStructure={() => setFreezeStructure(!freezeStructure)}
        onShowSessionSummary={() => {}}
        structuralChanges={structuralChanges}
        dataExtractions={dataExtractions}
        unresolvedSuggestions={unresolvedSuggestions}
        isAnalyzing={isAnalyzing}
        detectedDomain={detectedDomain}
      />
      
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,.csv"
        onChange={handleFileSelect}
        className="hidden"
      />
      
      <div className="flex flex-1 overflow-hidden">
        <Resizable
          size={{ width: leftWidth, height: '100%' }}
          onResizeStop={(e, direction, ref, d) => {
            setLeftWidth(leftWidth + d.width);
          }}
          enable={{ right: true }}
          minWidth={200}
          maxWidth={500}
          handleStyles={{
            right: {
              width: '4px',
              right: '0',
              cursor: 'col-resize',
            },
          }}
          handleClasses={{
            right: 'hover:bg-stone-400 transition-colors bg-stone-300',
          }}
        >
          <StructureMap
            structure={currentStructureTree}
            selectedNodeId={selectedNodeId}
            hoveredNodeId={hoveredNodeId}
            onSelectNode={setSelectedNodeId}
            onHoverNode={setHoveredNodeId}
          />
        </Resizable>

        <BeforeAfterView
          beforeContent={documentContent}
          afterContent={transformedContent}
          onBeforeChange={handleContentChange}
          selectedNodeId={selectedNodeId}
          hoveredNodeId={hoveredNodeId}
          sections={sections}
        />

        <Resizable
          size={{ width: rightWidth, height: '100%' }}
          onResizeStop={(e, direction, ref, d) => {
            setRightWidth(rightWidth + d.width);
          }}
          enable={{ left: true }}
          minWidth={280}
          maxWidth={600}
          handleStyles={{
            left: {
              width: '4px',
              left: '0',
              cursor: 'col-resize',
            },
          }}
          handleClasses={{
            left: 'hover:bg-stone-400 transition-colors bg-stone-300',
          }}
        >
          <div className="h-full flex flex-col overflow-hidden">
            <TypographySuitability />
            <TransformationQueue
              transformations={transformations}
              onToggle={toggleTransformation}
              onReorder={reorderTransformations}
              onUpdateScope={updateTransformationScope}
            />
          </div>
        </Resizable>
      </div>

      {showAnalysisModal && (
        <AnalysisModal
          onClose={() => setShowAnalysisModal(false)}
          onAcceptTransformations={handleAcceptTransformations}
        />
      )}



      <footer className="border-t border-stone-200 bg-stone-50 px-6 py-3 flex items-center justify-between">
        <span className="text-stone-500 text-sm">Rebar is a product of The Brick Wall.</span>
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="text-stone-600 hover:text-stone-900 transition-colors text-xs"
          title="Toggle dark mode"
        >
          {darkMode ? '☀️' : '🌙'}
        </button>
      </footer>
    </div>
  );
}

export default App;