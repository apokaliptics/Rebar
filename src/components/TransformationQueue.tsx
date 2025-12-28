import { useState } from 'react';
import { Settings, Info, GripVertical, AlertCircle, CheckCircle, HelpCircle } from 'lucide-react';
import { Transformation } from '../App';

interface TransformationQueueProps {
  transformations: Transformation[];
  onToggle: (id: string) => void;
  onReorder: (startIndex: number, endIndex: number) => void;
  onUpdateScope: (id: string, scope: Transformation['scope']) => void;
}

export function TransformationQueue({ 
  transformations, 
  onToggle, 
  onReorder,
  onUpdateScope 
}: TransformationQueueProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const getTypeColor = (type: Transformation['type']) => {
    switch (type) {
      case 'structure':
        return 'border-blue-300';
      case 'extraction':
        return 'border-green-300';
      case 'format':
        return 'border-amber-300';
      default:
        return 'border-stone-300';
    }
  };

  const getTypeLabel = (type: Transformation['type']) => {
    switch (type) {
      case 'structure':
        return 'Structure';
      case 'extraction':
        return 'Extract';
      case 'format':
        return 'Format';
      default:
        return 'Other';
    }
  };

  const getConfidenceIcon = (confidence: Transformation['confidence']) => {
    switch (confidence) {
      case 'high':
        return <CheckCircle className="w-3.5 h-3.5 text-green-600" strokeWidth={1.5} />;
      case 'medium':
        return <HelpCircle className="w-3.5 h-3.5 text-amber-600" strokeWidth={1.5} />;
      case 'ambiguous':
        return <AlertCircle className="w-3.5 h-3.5 text-red-600" strokeWidth={1.5} />;
    }
  };

  const getConfidenceLabel = (confidence: Transformation['confidence']) => {
    switch (confidence) {
      case 'high':
        return 'High confidence';
      case 'medium':
        return 'Medium confidence';
      case 'ambiguous':
        return 'Ambiguous — review carefully';
    }
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== dropIndex) {
      onReorder(draggedIndex, dropIndex);
    }
    setDraggedIndex(null);
  };

  return (
    <aside className="h-full flex flex-col bg-white overflow-hidden">
      <div className="border-b border-stone-200 bg-white px-4 py-3">
        <h2 className="text-stone-900">Transformation Queue</h2>
        <p className="text-xs text-stone-500 mt-1">
          {transformations.filter(t => t.enabled).length} of {transformations.length} active
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {transformations.length === 0 ? (
          <div className="flex items-center justify-center h-full px-6 text-center">
            <p className="text-sm text-stone-500">
              No transformations in queue. Document structure intact.
            </p>
          </div>
        ) : transformations.filter(t => t.enabled).length === 0 ? (
          <div className="flex items-center justify-center h-full px-6 text-center">
            <p className="text-sm text-stone-500">
              No changes applied. Document structure intact.
            </p>
          </div>
        ) : null}
        
        {transformations.map((transformation, index) => (
          <div
            key={transformation.id}
            draggable
            onDragStart={() => handleDragStart(index)}
            onDragOver={(e) => handleDragOver(e, index)}
            onDrop={(e) => handleDrop(e, index)}
            className={`border rounded transition-all ${ 
              transformation.enabled
                ? getTypeColor(transformation.type) + ' bg-white shadow-sm'
                : 'border-stone-200 bg-stone-50/50 opacity-50'
            } ${draggedIndex === index ? 'opacity-30' : ''}`}
          >
            <div className="p-3">
              <div className="flex items-start gap-2 mb-2">
                <div className="cursor-grab active:cursor-grabbing pt-0.5" title="Drag to reorder">
                  <GripVertical className="w-3.5 h-3.5 text-stone-400" strokeWidth={1.5} />
                </div>
                
                <label className="flex items-start cursor-pointer min-w-0 flex-1 gap-2">
                  <input
                    type="checkbox"
                    checked={transformation.enabled}
                    onChange={() => onToggle(transformation.id)}
                    className="w-4 h-4 mt-0.5 rounded border-stone-300 text-stone-800 focus:ring-stone-400 focus:ring-offset-0 cursor-pointer flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm text-stone-900 leading-tight block">
                      {transformation.title}
                    </span>
                  </div>
                </label>
                
                <span className="text-xs px-1.5 py-0.5 bg-stone-100 border border-stone-200 rounded text-stone-500 flex-shrink-0">
                  {index + 1}
                </span>
              </div>

              {transformation.enabled && (
                <>
                  <div className="ml-6 space-y-2.5 text-sm">
                    <div className="flex items-center gap-1.5 text-xs">
                      {getConfidenceIcon(transformation.confidence)}
                      <span className="text-stone-600 text-xs">
                        {getConfidenceLabel(transformation.confidence)}
                      </span>
                    </div>

                    <div>
                      <p className="text-xs text-stone-500 mb-1.5">Scope</p>
                      <div className="flex flex-col gap-1">
                        {(['document', 'section', 'selection'] as const).map((scope) => (
                          <button
                            key={scope}
                            onClick={() => onUpdateScope(transformation.id, scope)}
                            className={`px-2 py-1 text-xs border rounded transition-colors text-left ${
                              transformation.scope === scope
                                ? 'bg-stone-800 text-white border-stone-800'
                                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                            }`}
                          >
                            {scope.charAt(0).toUpperCase() + scope.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-stone-500 mb-1">Change</p>
                      <p className="text-xs text-stone-700 leading-relaxed">{transformation.changeDescription}</p>
                    </div>

                    <div>
                      <p className="text-xs text-stone-500 mb-1">Reason</p>
                      <p className="text-xs text-stone-700 leading-relaxed">{transformation.reason}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-2.5 pt-2.5 ml-6 border-t border-stone-200">
                    <button
                      className="flex items-center gap-1.5 px-2 py-1 text-xs border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 transition-colors"
                      title="Edit transformation rule"
                    >
                      <Settings className="w-3 h-3" strokeWidth={1.5} />
                      <span>Edit rule</span>
                    </button>
                    
                    <button
                      className="flex items-center gap-1.5 px-2 py-1 text-xs text-stone-600 hover:text-stone-900 transition-colors"
                      title="View details"
                    >
                      <Info className="w-3 h-3" strokeWidth={1.5} />
                      <span>Details</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-stone-200 bg-stone-50 px-4 py-3">
        <p className="text-xs text-stone-600">
          Transformations apply in sequence. Drag to reorder. Check to enable.
        </p>
      </div>
    </aside>
  );
}