import { Type, X } from 'lucide-react';
import { useState } from 'react';

interface TypographySuggestion {
  documentType: string;
  primaryRecommendation: {
    name: string;
    description: string;
    reason: string;
  };
  alternative: {
    name: string;
    description: string;
  };
}

export function TypographySuitability() {
  const [dismissed, setDismissed] = useState(false);

  const suggestion: TypographySuggestion = {
    documentType: 'Formal Report',
    primaryRecommendation: {
      name: 'Serif body with moderate spacing',
      description: 'Georgia or similar transitional serif for body text',
      reason: 'Document structure and language patterns indicate formal reporting context. Serif typefaces improve readability in extended prose and signal professional authority.',
    },
    alternative: {
      name: 'Humanist sans-serif',
      description: 'Open Sans or similar for screen-optimized reading',
    },
  };

  if (dismissed) return null;

  return (
    <div className="border-b border-stone-200 bg-blue-50 border-t border-blue-200">
      <div className="px-4 py-3">
        <div className="flex items-start gap-3">
          <div className="p-1.5 bg-blue-100 rounded flex-shrink-0">
            <Type className="w-4 h-4 text-blue-700" strokeWidth={1.5} />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <h3 className="text-sm text-stone-900">Typographic Suitability</h3>
                <p className="text-xs text-stone-600 mt-0.5">
                  Detected: {suggestion.documentType}
                </p>
              </div>
              
              <button
                onClick={() => setDismissed(true)}
                className="p-1 hover:bg-blue-100 rounded transition-colors flex-shrink-0"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5 text-stone-600" strokeWidth={1.5} />
              </button>
            </div>

            <div className="space-y-2.5 text-sm">
              <div>
                <p className="text-xs text-stone-600 mb-1">Recommendation</p>
                <p className="text-stone-800">{suggestion.primaryRecommendation.name}</p>
                <p className="text-xs text-stone-600 mt-1">
                  {suggestion.primaryRecommendation.description}
                </p>
              </div>

              <div className="text-xs text-stone-600 bg-white border border-blue-200 rounded px-2 py-1.5">
                {suggestion.primaryRecommendation.reason}
              </div>

              <details className="text-xs">
                <summary className="cursor-pointer text-stone-600 hover:text-stone-900">
                  Alternative option
                </summary>
                <div className="mt-1.5 text-stone-700">
                  <p>{suggestion.alternative.name}</p>
                  <p className="text-stone-600 mt-0.5">{suggestion.alternative.description}</p>
                </div>
              </details>
            </div>

            <div className="mt-3 pt-2 border-t border-blue-200 text-xs text-stone-600">
              This is advisory only. Typography is not automatically applied.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
