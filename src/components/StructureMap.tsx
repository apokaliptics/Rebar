import { useState } from 'react';
import { ChevronRight, ChevronDown, FileText, Heading1, List, Type, Calendar, DollarSign, AlertCircle, SlidersHorizontal } from 'lucide-react';
import { StructureNode } from '../App';

interface StructureMapProps {
  structure: StructureNode[];
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  onHoverNode: (nodeId: string | null) => void;
}

type DensityMode = 'compact' | 'comfortable';

export function StructureMap({
  structure,
  selectedNodeId,
  hoveredNodeId,
  onSelectNode,
  onHoverNode,
}: StructureMapProps) {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(
    new Set(['doc', 'sec1', 'sec2', 'sec3', 'sec4'])
  );
  const [density, setDensity] = useState<DensityMode>('comfortable');
  const [showDensityMenu, setShowDensityMenu] = useState(false);

  const toggleNode = (nodeId: string) => {
    setExpandedNodes(prev => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  };

  const getIcon = (type: string) => {
    if (type === 'Document') return FileText;
    if (type === 'Heading') return Heading1;
    if (type.includes('List')) return List;
    if (type.includes('DateTime') || type.includes('Date')) return Calendar;
    if (type.includes('Currency')) return DollarSign;
    if (type.includes('run-on')) return AlertCircle;
    return Type;
  };

  const renderNode = (node: StructureNode, depth: number = 0) => {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expandedNodes.has(node.id);
    const isSelected = selectedNodeId === node.id;
    const isHovered = hoveredNodeId === node.id;
    const Icon = getIcon(node.type);

    const paddingY = density === 'compact' ? 'py-1' : 'py-1.5';

    return (
      <div key={node.id}>
        <div
          className={`flex items-center gap-2 ${paddingY} px-3 cursor-pointer transition-colors ${
            isSelected
              ? 'bg-stone-200 text-stone-900'
              : isHovered
              ? 'bg-stone-100 text-stone-800'
              : 'text-stone-700 hover:bg-stone-50'
          }`}
          style={{ paddingLeft: `${depth * 20 + 12}px` }}
          onClick={() => onSelectNode(node.id)}
          onMouseEnter={() => onHoverNode(node.id)}
          onMouseLeave={() => onHoverNode(null)}
        >
          {hasChildren ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleNode(node.id);
              }}
              className="flex-shrink-0 w-4 h-4 flex items-center justify-center"
            >
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" strokeWidth={2} />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" strokeWidth={2} />
              )}
            </button>
          ) : (
            <div className="w-4" />
          )}
          
          <Icon className="w-4 h-4 flex-shrink-0" strokeWidth={1.5} />
          
          <div className="flex-1 min-w-0">
            <div className={`${density === 'compact' ? 'text-xs' : 'text-sm'} font-mono truncate`}>
              {node.type}
            </div>
            {density === 'comfortable' && node.label && node.type !== node.label && (
              <div className="text-xs text-stone-500 truncate">{node.label}</div>
            )}
          </div>
        </div>
        
        {hasChildren && isExpanded && (
          <div>
            {node.children!.map(child => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className="h-full flex flex-col bg-stone-50 border-r border-stone-200">
      <div className="border-b border-stone-200 px-4 py-3 flex items-center justify-between bg-white">
        <div>
          <h2 className="text-stone-800">Structure Map</h2>
          <p className="text-xs text-stone-500 mt-1">Detected document structure</p>
        </div>
        
        <div className="relative">
          <button
            onClick={() => setShowDensityMenu(!showDensityMenu)}
            className="p-1.5 hover:bg-stone-100 rounded transition-colors"
            title="Adjust density"
          >
            <SlidersHorizontal className="w-4 h-4 text-stone-500" strokeWidth={1.5} />
          </button>
          
          {showDensityMenu && (
            <div className="absolute right-0 top-full mt-1 bg-white border border-stone-300 rounded shadow-lg z-10 min-w-[140px]">
              <button
                onClick={() => {
                  setDensity('comfortable');
                  setShowDensityMenu(false);
                }}
                className={`w-full text-left px-3 py-2 text-sm hover:bg-stone-50 transition-colors ${
                  density === 'comfortable' ? 'bg-stone-100 text-stone-900' : 'text-stone-700'
                }`}
              >
                Comfortable
              </button>
              <button
                onClick={() => {
                  setDensity('compact');
                  setShowDensityMenu(false);
                }}
                className={`w-full text-left px-3 py-2 text-sm hover:bg-stone-50 transition-colors ${
                  density === 'compact' ? 'bg-stone-100 text-stone-900' : 'text-stone-700'
                }`}
              >
                Compact
              </button>
            </div>
          )}
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto py-2">
        {structure.map(node => renderNode(node))}
      </div>
    </aside>
  );
}