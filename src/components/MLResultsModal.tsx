import { useState } from 'react';
import { 
  X, 
  CheckCircle, 
  AlertCircle, 
  TrendingUp, 
  BarChart3, 
  Database,
  Zap,
  Settings,
  ChevronDown,
  ChevronRight,
  FileText,
  Target,
  Gauge,
  ThumbsUp,
  ThumbsDown,
  Edit3,
} from 'lucide-react';
import {
  paragraphSplitModelArtifact,
  getAllThresholds,
  applyPreset,
  thresholdPresets,
  getTelemetrySummary,
  getFeedbackCount,
  type ThresholdConfig,
} from '../ml';

// =============================================================================
// Embedded ML Results Data (from Final Product folder)
// =============================================================================

const documentSplitReport = {
  report: {
    "0": { precision: 0.9935, recall: 0.9910, "f1-score": 0.9923, support: 6360 },
    "1": { precision: 0.9781, recall: 0.9842, "f1-score": 0.9811, support: 2588 },
    accuracy: 0.9890,
    "macro avg": { precision: 0.9858, recall: 0.9876, "f1-score": 0.9867, support: 8948 },
    "weighted avg": { precision: 0.9891, recall: 0.9890, "f1-score": 0.9891, support: 8948 },
  },
  confusion_matrix: [[6303, 57], [41, 2547]] as [[number, number], [number, number]],
};

const filterResults: Record<string, Record<string, { n: number; frac_orig: number; frac_filtered: number; mean_prob: number }>> = {
  messy: {
    "0.5": { n: 1380, frac_orig: 0.998, frac_filtered: 0.783, mean_prob: 0.990 },
    "0.6": { n: 1380, frac_orig: 0.997, frac_filtered: 0.783, mean_prob: 0.990 },
    "0.7": { n: 1380, frac_orig: 0.996, frac_filtered: 0.782, mean_prob: 0.990 },
    "0.8": { n: 1380, frac_orig: 0.993, frac_filtered: 0.781, mean_prob: 0.990 },
    "0.9": { n: 1380, frac_orig: 0.979, frac_filtered: 0.778, mean_prob: 0.990 },
  },
  ocr: {
    "0.5": { n: 1267, frac_orig: 0.997, frac_filtered: 0.750, mean_prob: 0.987 },
    "0.6": { n: 1267, frac_orig: 0.996, frac_filtered: 0.750, mean_prob: 0.987 },
    "0.7": { n: 1267, frac_orig: 0.994, frac_filtered: 0.750, mean_prob: 0.987 },
    "0.8": { n: 1267, frac_orig: 0.988, frac_filtered: 0.747, mean_prob: 0.987 },
    "0.9": { n: 1267, frac_orig: 0.970, frac_filtered: 0.740, mean_prob: 0.987 },
  },
  wiki: {
    "0.5": { n: 2875, frac_orig: 0.930, frac_filtered: 0.237, mean_prob: 0.886 },
    "0.6": { n: 2875, frac_orig: 0.885, frac_filtered: 0.234, mean_prob: 0.886 },
    "0.7": { n: 2875, frac_orig: 0.804, frac_filtered: 0.232, mean_prob: 0.886 },
    "0.8": { n: 2875, frac_orig: 0.763, frac_filtered: 0.227, mean_prob: 0.886 },
    "0.9": { n: 2875, frac_orig: 0.721, frac_filtered: 0.221, mean_prob: 0.886 },
  },
  arxiv: {
    "0.5": { n: 596, frac_orig: 0.995, frac_filtered: 0.842, mean_prob: 0.978 },
    "0.6": { n: 596, frac_orig: 0.993, frac_filtered: 0.840, mean_prob: 0.978 },
    "0.7": { n: 596, frac_orig: 0.990, frac_filtered: 0.838, mean_prob: 0.978 },
    "0.8": { n: 596, frac_orig: 0.985, frac_filtered: 0.835, mean_prob: 0.978 },
    "0.9": { n: 596, frac_orig: 0.975, frac_filtered: 0.830, mean_prob: 0.978 },
  },
  edgar: {
    "0.5": { n: 830, frac_orig: 0.992, frac_filtered: 0.815, mean_prob: 0.982 },
    "0.6": { n: 830, frac_orig: 0.990, frac_filtered: 0.812, mean_prob: 0.982 },
    "0.7": { n: 830, frac_orig: 0.987, frac_filtered: 0.808, mean_prob: 0.982 },
    "0.8": { n: 830, frac_orig: 0.982, frac_filtered: 0.803, mean_prob: 0.982 },
    "0.9": { n: 830, frac_orig: 0.970, frac_filtered: 0.795, mean_prob: 0.982 },
  },
};

const stressTestsSummary = {
  messy_essays: { n: 914, frac_orig: 1.0, frac_filtered: 1.0, avg_prob_split: 0.998 },
  ocr_synth: { n: 846, frac_orig: 1.0, frac_filtered: 0.994, avg_prob_split: 0.997 },
};

// Sample error cases for display
const sampleFalseNegatives = [
  { prob: 0.006, source: "bawe_6014b.md", textBefore: "Samways, M.J., Taylor, S...", textAfter: "Vreyson, M.J.B., Saleh, K.M..." },
  { prob: 0.101, source: "bawe_0255c.md", textBefore: "Kassim, Hussein, 'Policy Networks...", textAfter: "Knill, Christoph, and Lehmkuhl..." },
  { prob: 0.117, source: "bawe_0255c.md", textBefore: "Skogstad, Grace, 'Legitimacy...", textAfter: "Tsebelis, George, and Garrett..." },
];

const sampleFalsePositives = [
  { prob: 0.999, source: "bawe_0255c.md", textBefore: "...EIOP), Vol.3, No.", textAfter: "7(1999)," },
  { prob: 0.998, source: "bawe_0194i.md", textBefore: "...randomised controlled trial.", textAfter: "J Am Med Ass." },
  { prob: 0.997, source: "bawe_0312h.md", textBefore: "'Samuel Warren: A Victorian...'.", textAfter: "12," },
];

// =============================================================================
// Component
// =============================================================================

interface MLResultsModalProps {
  onClose: () => void;
}

type TabId = 'overview' | 'domains' | 'errors' | 'thresholds' | 'feedback';

export function MLResultsModal({ onClose }: MLResultsModalProps) {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [expandedDomain, setExpandedDomain] = useState<string | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<'conservative' | 'balanced' | 'aggressive'>('balanced');
  
  const artifact = paragraphSplitModelArtifact;
  const thresholds = getAllThresholds();
  const telemetry = getTelemetrySummary();
  const feedbackCount = getFeedbackCount();

  const handlePresetChange = (preset: 'conservative' | 'balanced' | 'aggressive') => {
    setSelectedPreset(preset);
    applyPreset(preset);
  };

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'domains', label: 'Domain Results', icon: <Database className="w-4 h-4" /> },
    { id: 'errors', label: 'Error Analysis', icon: <AlertCircle className="w-4 h-4" /> },
    { id: 'thresholds', label: 'Thresholds', icon: <Settings className="w-4 h-4" /> },
    { id: 'feedback', label: 'Feedback', icon: <TrendingUp className="w-4 h-4" /> },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white border border-stone-300 rounded shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="border-b border-stone-200 px-6 py-4 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Zap className="w-6 h-6 text-amber-500" strokeWidth={1.5} />
              <h2 className="text-lg text-stone-900">ML Model Results</h2>
              <span className="text-xs px-2 py-0.5 bg-stone-100 border border-stone-200 rounded text-stone-600">
                v{artifact.metadata.version}
              </span>
            </div>
            <p className="text-sm text-stone-600 mt-1">
              Paragraph-split detection model performance and configuration
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-stone-100 rounded transition-colors"
          >
            <X className="w-5 h-5 text-stone-600" strokeWidth={1.5} />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-stone-200 px-6">
          <div className="flex gap-1">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm transition-colors border-b-2 -mb-px ${
                  activeTab === tab.id
                    ? 'border-stone-800 text-stone-900'
                    : 'border-transparent text-stone-500 hover:text-stone-700'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'overview' && (
            <OverviewTab report={documentSplitReport} stressTests={stressTestsSummary} artifact={artifact} />
          )}
          {activeTab === 'domains' && (
            <DomainsTab 
              filterResults={filterResults} 
              expandedDomain={expandedDomain}
              onToggleDomain={(d) => setExpandedDomain(expandedDomain === d ? null : d)}
            />
          )}
          {activeTab === 'errors' && (
            <ErrorsTab falseNegatives={sampleFalseNegatives} falsePositives={sampleFalsePositives} />
          )}
          {activeTab === 'thresholds' && (
            <ThresholdsTab 
              thresholds={thresholds} 
              selectedPreset={selectedPreset}
              onPresetChange={handlePresetChange}
            />
          )}
          {activeTab === 'feedback' && (
            <FeedbackTab telemetry={telemetry} feedbackCount={feedbackCount} />
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-stone-200 px-6 py-4 flex items-center justify-between bg-stone-50">
          <div className="text-xs text-stone-500">
            Last trained: {artifact.metadata.training_date?.split('T')[0] || 'Unknown'}
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-stone-800 hover:bg-stone-900 text-white transition-colors text-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// Tab Components
// =============================================================================

function OverviewTab({ 
  report, 
  stressTests, 
  artifact 
}: { 
  report: typeof documentSplitReport; 
  stressTests: typeof stressTestsSummary;
  artifact: typeof paragraphSplitModelArtifact;
}) {
  const cm = report.confusion_matrix;
  const tn = cm[0][0], fp = cm[0][1], fn = cm[1][0], tp = cm[1][1];

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-4 gap-4">
        <MetricCard 
          label="Accuracy" 
          value={`${(report.report.accuracy * 100).toFixed(1)}%`}
          icon={<Target className="w-5 h-5 text-green-600" />}
          trend="up"
        />
        <MetricCard 
          label="F1 Score" 
          value={`${(report.report["weighted avg"]["f1-score"] * 100).toFixed(1)}%`}
          icon={<Gauge className="w-5 h-5 text-blue-600" />}
          trend="up"
        />
        <MetricCard 
          label="Precision" 
          value={`${(report.report["weighted avg"].precision * 100).toFixed(1)}%`}
          icon={<CheckCircle className="w-5 h-5 text-emerald-600" />}
        />
        <MetricCard 
          label="Recall" 
          value={`${(report.report["weighted avg"].recall * 100).toFixed(1)}%`}
          icon={<TrendingUp className="w-5 h-5 text-purple-600" />}
        />
      </div>

      {/* Confusion Matrix */}
      <div className="bg-stone-50 border border-stone-200 rounded p-4">
        <h3 className="text-sm font-medium text-stone-900 mb-3">Confusion Matrix</h3>
        <div className="flex items-center gap-8">
          <div className="grid grid-cols-2 gap-1 text-center">
            <div className="bg-green-100 border border-green-200 rounded p-3">
              <div className="text-2xl font-semibold text-green-700">{tn.toLocaleString()}</div>
              <div className="text-xs text-green-600">True Neg</div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded p-3">
              <div className="text-2xl font-semibold text-red-600">{fp}</div>
              <div className="text-xs text-red-500">False Pos</div>
            </div>
            <div className="bg-orange-50 border border-orange-200 rounded p-3">
              <div className="text-2xl font-semibold text-orange-600">{fn}</div>
              <div className="text-xs text-orange-500">False Neg</div>
            </div>
            <div className="bg-green-100 border border-green-200 rounded p-3">
              <div className="text-2xl font-semibold text-green-700">{tp.toLocaleString()}</div>
              <div className="text-xs text-green-600">True Pos</div>
            </div>
          </div>
          <div className="flex-1 text-sm text-stone-600 space-y-2">
            <p><strong>Total samples:</strong> {(tn + fp + fn + tp).toLocaleString()}</p>
            <p><strong>Split boundaries (class 1):</strong> {(fn + tp).toLocaleString()}</p>
            <p><strong>Non-split (class 0):</strong> {(tn + fp).toLocaleString()}</p>
            <p className="text-xs text-stone-500 mt-3">
              The model achieves high accuracy on document-level holdout test set.
            </p>
          </div>
        </div>
      </div>

      {/* Stress Tests */}
      <div className="bg-stone-50 border border-stone-200 rounded p-4">
        <h3 className="text-sm font-medium text-stone-900 mb-3">Stress Tests</h3>
        <div className="grid grid-cols-2 gap-4">
          {Object.entries(stressTests).map(([name, result]) => (
            <div key={name} className="bg-white border border-stone-200 rounded p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-stone-700">{name.replace('_', ' ')}</span>
                <span className={`text-xs px-2 py-0.5 rounded ${
                  result.frac_filtered >= 0.99 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-amber-100 text-amber-700'
                }`}>
                  {(result.frac_filtered * 100).toFixed(1)}% pass
                </span>
              </div>
              <div className="mt-2 text-xs text-stone-500">
                {result.n} samples · avg prob: {result.avg_prob_split.toFixed(3)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Model Info */}
      <div className="bg-blue-50 border border-blue-200 rounded p-4">
        <h3 className="text-sm font-medium text-blue-900 mb-2">Model Information</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-blue-600">Version:</span>{' '}
            <span className="text-blue-900">{artifact.metadata.version}</span>
          </div>
          <div>
            <span className="text-blue-600">Features:</span>{' '}
            <span className="text-blue-900">{artifact.feature_names.length}</span>
          </div>
          <div>
            <span className="text-blue-600">Datasets:</span>{' '}
            <span className="text-blue-900">{artifact.metadata.datasets?.join(', ') || 'N/A'}</span>
          </div>
          <div>
            <span className="text-blue-600">Research Only:</span>{' '}
            <span className="text-blue-900">{artifact.metadata.research_only ? 'Yes' : 'No'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function DomainsTab({ 
  filterResults, 
  expandedDomain,
  onToggleDomain 
}: { 
  filterResults: typeof filterResults;
  expandedDomain: string | null;
  onToggleDomain: (domain: string) => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-600 mb-4">
        Performance breakdown by document domain at various probability thresholds.
      </p>
      
      {Object.entries(filterResults).map(([domain, thresholds]) => (
        <div key={domain} className="border border-stone-200 rounded overflow-hidden">
          <button
            onClick={() => onToggleDomain(domain)}
            className="w-full flex items-center justify-between px-4 py-3 bg-stone-50 hover:bg-stone-100 transition-colors"
          >
            <div className="flex items-center gap-3">
              {expandedDomain === domain ? (
                <ChevronDown className="w-4 h-4 text-stone-500" />
              ) : (
                <ChevronRight className="w-4 h-4 text-stone-500" />
              )}
              <span className="font-medium text-stone-800 capitalize">{domain}</span>
              <span className="text-xs text-stone-500">
                {thresholds["0.7"].n.toLocaleString()} samples
              </span>
            </div>
            <div className="text-sm text-stone-600">
              Mean prob: {thresholds["0.7"].mean_prob.toFixed(3)}
            </div>
          </button>
          
          {expandedDomain === domain && (
            <div className="p-4 bg-white">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-stone-500 border-b border-stone-200">
                    <th className="pb-2">Threshold</th>
                    <th className="pb-2">Original Frac</th>
                    <th className="pb-2">Filtered Frac</th>
                    <th className="pb-2">Reduction</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(thresholds).map(([thresh, data]) => (
                    <tr key={thresh} className="border-b border-stone-100 last:border-0">
                      <td className="py-2 font-medium">{thresh}</td>
                      <td className="py-2">{(data.frac_orig * 100).toFixed(1)}%</td>
                      <td className="py-2">{(data.frac_filtered * 100).toFixed(1)}%</td>
                      <td className="py-2">
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          data.frac_orig - data.frac_filtered < 0.1
                            ? 'bg-green-100 text-green-700'
                            : data.frac_orig - data.frac_filtered < 0.3
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-red-100 text-red-700'
                        }`}>
                          -{((data.frac_orig - data.frac_filtered) * 100).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function ErrorsTab({ 
  falseNegatives, 
  falsePositives 
}: { 
  falseNegatives: typeof sampleFalseNegatives;
  falsePositives: typeof sampleFalsePositives;
}) {
  return (
    <div className="space-y-6">
      {/* False Negatives */}
      <div>
        <h3 className="text-sm font-medium text-stone-900 mb-3 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-orange-500" />
          Top False Negatives (Missed Splits)
        </h3>
        <p className="text-xs text-stone-500 mb-3">
          Cases where the model predicted no split but there should have been one.
        </p>
        <div className="space-y-2">
          {falseNegatives.map((example, i) => (
            <div key={i} className="bg-orange-50 border border-orange-200 rounded p-3">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <FileText className="w-3 h-3 text-orange-500" />
                    <span className="text-xs text-orange-700 truncate">{example.source}</span>
                  </div>
                  <div className="text-sm text-stone-700">
                    <span className="text-stone-500">...{example.textBefore}</span>
                    <span className="mx-2 px-1 bg-orange-200 rounded text-orange-800">⟷</span>
                    <span className="text-stone-500">{example.textAfter}...</span>
                  </div>
                </div>
                <div className="text-right ml-4">
                  <div className="text-lg font-semibold text-orange-700">
                    {(example.prob * 100).toFixed(1)}%
                  </div>
                  <div className="text-xs text-orange-500">predicted</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* False Positives */}
      <div>
        <h3 className="text-sm font-medium text-stone-900 mb-3 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500" />
          Top False Positives (Incorrect Splits)
        </h3>
        <p className="text-xs text-stone-500 mb-3">
          Cases where the model predicted a split but there shouldn't have been one.
        </p>
        <div className="space-y-2">
          {falsePositives.map((example, i) => (
            <div key={i} className="bg-red-50 border border-red-200 rounded p-3">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <FileText className="w-3 h-3 text-red-500" />
                    <span className="text-xs text-red-700 truncate">{example.source}</span>
                  </div>
                  <div className="text-sm text-stone-700">
                    <span className="text-stone-500">...{example.textBefore}</span>
                    <span className="mx-2 px-1 bg-red-200 rounded text-red-800">✗</span>
                    <span className="text-stone-500">{example.textAfter}...</span>
                  </div>
                </div>
                <div className="text-right ml-4">
                  <div className="text-lg font-semibold text-red-700">
                    {(example.prob * 100).toFixed(1)}%
                  </div>
                  <div className="text-xs text-red-500">predicted</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-stone-100 border border-stone-200 rounded p-4 text-sm text-stone-600">
        <strong>Analysis:</strong> Most false positives occur in citation/reference sections where 
        punctuation patterns mimic paragraph boundaries. False negatives often occur in list-like 
        structures where items are semantically distinct but syntactically connected.
      </div>
    </div>
  );
}

function ThresholdsTab({ 
  thresholds, 
  selectedPreset,
  onPresetChange 
}: { 
  thresholds: ThresholdConfig;
  selectedPreset: 'conservative' | 'balanced' | 'aggressive';
  onPresetChange: (preset: 'conservative' | 'balanced' | 'aggressive') => void;
}) {
  const presets = ['conservative', 'balanced', 'aggressive'] as const;

  return (
    <div className="space-y-6">
      {/* Preset Selector */}
      <div>
        <h3 className="text-sm font-medium text-stone-900 mb-3">Threshold Preset</h3>
        <div className="flex gap-2">
          {presets.map(preset => (
            <button
              key={preset}
              onClick={() => onPresetChange(preset)}
              className={`px-4 py-2 rounded border text-sm capitalize transition-colors ${
                selectedPreset === preset
                  ? 'bg-stone-800 text-white border-stone-800'
                  : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
        <p className="text-xs text-stone-500 mt-2">
          {selectedPreset === 'conservative' && 'Higher thresholds = fewer suggestions, higher precision'}
          {selectedPreset === 'balanced' && 'Default thresholds balance precision and recall'}
          {selectedPreset === 'aggressive' && 'Lower thresholds = more suggestions, higher recall'}
        </p>
      </div>

      {/* Current Thresholds */}
      <div>
        <h3 className="text-sm font-medium text-stone-900 mb-3">Active Thresholds by Domain</h3>
        <div className="bg-stone-50 border border-stone-200 rounded overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-stone-100 text-left text-stone-600">
                <th className="px-4 py-2">Domain</th>
                <th className="px-4 py-2">Threshold</th>
                <th className="px-4 py-2">Description</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(thresholdPresets[selectedPreset]).map(([domain, threshold]) => (
                <tr key={domain} className="border-t border-stone-200">
                  <td className="px-4 py-2 font-medium capitalize">{domain}</td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 bg-stone-200 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-stone-600 rounded-full"
                          style={{ width: `${threshold * 100}%` }}
                        />
                      </div>
                      <span>{(threshold * 100).toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-2 text-stone-500">
                    {getThresholdDescription(domain, threshold)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded p-4 text-sm text-blue-800">
        <strong>Note:</strong> Per-domain thresholds allow fine-tuning based on document characteristics. 
        OCR and transcript documents use lower thresholds due to noise, while academic papers use higher 
        thresholds to minimize false positives.
      </div>
    </div>
  );
}

function FeedbackTab({ 
  telemetry, 
  feedbackCount 
}: { 
  telemetry: ReturnType<typeof getTelemetrySummary>;
  feedbackCount: number;
}) {
  const retrainThreshold = 2000;
  const progress = Math.min(100, (feedbackCount / retrainThreshold) * 100);

  return (
    <div className="space-y-6">
      {/* Telemetry Stats */}
      <div>
        <h3 className="text-sm font-medium text-stone-900 mb-3">Session Statistics</h3>
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-stone-50 border border-stone-200 rounded p-3 text-center">
            <div className="text-2xl font-semibold text-stone-800">{telemetry.totalSuggestions}</div>
            <div className="text-xs text-stone-500">Suggestions</div>
          </div>
          <div className="bg-green-50 border border-green-200 rounded p-3 text-center">
            <div className="text-2xl font-semibold text-green-700 flex items-center justify-center gap-1">
              <ThumbsUp className="w-5 h-5" />
              {(telemetry.acceptRate * 100).toFixed(0)}%
            </div>
            <div className="text-xs text-green-600">Accept Rate</div>
          </div>
          <div className="bg-red-50 border border-red-200 rounded p-3 text-center">
            <div className="text-2xl font-semibold text-red-700 flex items-center justify-center gap-1">
              <ThumbsDown className="w-5 h-5" />
              {(telemetry.rejectRate * 100).toFixed(0)}%
            </div>
            <div className="text-xs text-red-600">Reject Rate</div>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded p-3 text-center">
            <div className="text-2xl font-semibold text-amber-700 flex items-center justify-center gap-1">
              <Edit3 className="w-5 h-5" />
              {(telemetry.editRate * 100).toFixed(0)}%
            </div>
            <div className="text-xs text-amber-600">Edit Rate</div>
          </div>
        </div>
      </div>

      {/* Retraining Progress */}
      <div className="bg-stone-50 border border-stone-200 rounded p-4">
        <h3 className="text-sm font-medium text-stone-900 mb-3">Retraining Progress</h3>
        <div className="mb-2">
          <div className="flex justify-between text-xs text-stone-600 mb-1">
            <span>Feedback collected: {feedbackCount.toLocaleString()}</span>
            <span>Target: {retrainThreshold.toLocaleString()}</span>
          </div>
          <div className="w-full h-3 bg-stone-200 rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all ${
                progress >= 100 ? 'bg-green-500' : 'bg-blue-500'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        <p className="text-xs text-stone-500">
          {progress >= 100 
            ? '✓ Ready for retraining! Sufficient feedback has been collected.'
            : `${(retrainThreshold - feedbackCount).toLocaleString()} more feedback entries needed to trigger automated retraining.`
          }
        </p>
      </div>

      {/* Feedback Actions */}
      <div className="flex gap-3">
        <button className="flex-1 px-4 py-2 bg-stone-100 border border-stone-300 hover:bg-stone-200 transition-colors text-sm rounded">
          Export Feedback Data
        </button>
        <button 
          className="flex-1 px-4 py-2 bg-stone-800 text-white hover:bg-stone-900 transition-colors text-sm rounded disabled:opacity-50"
          disabled={feedbackCount < 100}
        >
          Trigger Manual Retrain
        </button>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded p-4 text-sm text-amber-800">
        <strong>Privacy Note:</strong> Feedback data is stored locally and pseudonymized before 
        being used for retraining. User IDs are hashed and no raw document content is retained 
        in feedback logs.
      </div>
    </div>
  );
}

// =============================================================================
// Helper Components
// =============================================================================

function MetricCard({ 
  label, 
  value, 
  icon, 
  trend 
}: { 
  label: string; 
  value: string; 
  icon: React.ReactNode;
  trend?: 'up' | 'down';
}) {
  return (
    <div className="bg-white border border-stone-200 rounded p-4">
      <div className="flex items-center justify-between mb-2">
        {icon}
        {trend === 'up' && <TrendingUp className="w-4 h-4 text-green-500" />}
      </div>
      <div className="text-2xl font-semibold text-stone-800">{value}</div>
      <div className="text-xs text-stone-500">{label}</div>
    </div>
  );
}

function getThresholdDescription(domain: string, threshold: number): string {
  const descriptions: Record<string, string> = {
    default: 'Default threshold for unknown domains',
    wiki: 'Wikipedia articles with clear structure',
    arxiv: 'Academic papers requiring high precision',
    ocr: 'OCR text with potential noise',
    transcript: 'Speech transcripts lacking punctuation',
    messy: 'Documents with inconsistent formatting',
    edgar: 'Financial/regulatory documents',
    ielts: 'Student essays and academic writing',
  };
  return descriptions[domain] || `Threshold: ${(threshold * 100).toFixed(0)}%`;
}
