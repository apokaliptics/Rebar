import { X, CheckCircle, AlertCircle } from 'lucide-react';
import { Transformation } from '../App';

interface AnalysisModalProps {
  onClose: () => void;
  onAcceptTransformations: (transformations: Transformation[]) => void;
}

export function AnalysisModal({ onClose, onAcceptTransformations }: AnalysisModalProps) {
  // Simulated AI analysis results
  const proposedTransformations: Transformation[] = [
    {
      id: 'auto-trans-1',
      title: 'Normalize heading hierarchy',
      changeDescription: 'Convert ALL CAPS headings to title case with consistent levels',
      reason: 'Inconsistent heading case detected; standardization improves document structure',
      nodeId: 'auto-h1',
      type: 'structure',
      enabled: true,
      confidence: 'high',
      scope: 'document',
      apply: (content: string) => content,
    },
    {
      id: 'auto-trans-2',
      title: 'Split compound sentences',
      changeDescription: 'Break sentences with multiple independent clauses',
      reason: 'Long sentences detected (>40 words); splitting improves readability',
      nodeId: 'auto-p1',
      type: 'format',
      enabled: true,
      confidence: 'medium',
      scope: 'document',
      apply: (content: string) => content,
    },
    {
      id: 'auto-trans-3',
      title: 'Extract inline citations',
      changeDescription: 'Move parenthetical citations to structured reference format',
      reason: 'Academic citation pattern detected (Author, Year)',
      nodeId: 'auto-cite1',
      type: 'extraction',
      enabled: false,
      confidence: 'ambiguous',
      scope: 'section',
      apply: (content: string) => content,
    },
  ];

  const handleAccept = () => {
    onAcceptTransformations(proposedTransformations.filter(t => t.enabled));
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white border border-stone-300 rounded shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        <div className="border-b border-stone-200 px-6 py-4 flex items-start justify-between">
          <div>
            <h2 className="text-lg text-stone-900">Automated Analysis</h2>
            <p className="text-sm text-stone-600 mt-1">
              Review proposed transformations before adding to queue
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-stone-100 rounded transition-colors"
          >
            <X className="w-5 h-5 text-stone-600" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded px-4 py-3 text-sm">
            <p className="text-amber-900">
              <strong>Review required:</strong> These are automated suggestions based on pattern detection.
              All transformations are user-controlled and reversible.
            </p>
          </div>

          <div className="space-y-3">
            {proposedTransformations.map((transformation) => (
              <div
                key={transformation.id}
                className={`border rounded transition-all ${
                  transformation.enabled
                    ? 'border-blue-300 bg-white'
                    : 'border-stone-200 bg-stone-50 opacity-60'
                }`}
              >
                <div className="p-4">
                  <div className="flex items-start gap-3 mb-3">
                    <input
                      type="checkbox"
                      checked={transformation.enabled}
                      onChange={() => {}}
                      className="mt-0.5 w-4 h-4 rounded border-stone-300 text-stone-800 focus:ring-stone-400 cursor-pointer flex-shrink-0"
                      disabled
                    />
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm text-stone-900">
                          {transformation.title}
                        </h3>
                        
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {transformation.confidence === 'high' ? (
                            <CheckCircle className="w-4 h-4 text-green-600" strokeWidth={1.5} />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-amber-600" strokeWidth={1.5} />
                          )}
                          <span className="text-xs px-2 py-0.5 bg-stone-100 border border-stone-200 rounded text-stone-600">
                            {transformation.type}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-stone-600 mt-2">
                        {transformation.changeDescription}
                      </p>

                      <div className="mt-2 pt-2 border-t border-stone-200">
                        <p className="text-xs text-stone-600">
                          <strong>Reason:</strong> {transformation.reason}
                        </p>
                      </div>

                      <div className="mt-2 flex items-center gap-2 text-xs">
                        <span className="text-stone-500">Scope:</span>
                        <span className="px-2 py-0.5 bg-white border border-stone-300 rounded text-stone-700">
                          {transformation.scope}
                        </span>
                        <span className="text-stone-500">•</span>
                        <span className={`${
                          transformation.confidence === 'high'
                            ? 'text-green-700'
                            : transformation.confidence === 'medium'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }`}>
                          {transformation.confidence === 'high'
                            ? 'High confidence'
                            : transformation.confidence === 'medium'
                            ? 'Medium confidence'
                            : 'Ambiguous — review carefully'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-stone-200 pt-4 mt-6 text-xs text-stone-600">
            <p>
              These transformations will be added to your Transformation Queue where you can
              further adjust scope, reorder, or disable them before export.
            </p>
          </div>
        </div>

        <div className="border-t border-stone-200 px-6 py-4 flex items-center justify-between bg-stone-50">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 transition-colors text-sm"
          >
            Cancel
          </button>
          
          <button
            onClick={handleAccept}
            className="px-4 py-2 bg-stone-800 hover:bg-stone-900 text-white transition-colors text-sm"
          >
            Add {proposedTransformations.filter(t => t.enabled).length} to Queue
          </button>
        </div>
      </div>
    </div>
  );
}
