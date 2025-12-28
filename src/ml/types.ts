/**
 * ML Types for Paragraph-Split Model Integration
 * 
 * This module defines all TypeScript interfaces for the logistic regression
 * paragraph-split model, including the model artifact, inference requests/responses,
 * feedback payloads, and telemetry events.
 */

// =============================================================================
// Model Artifact Types
// =============================================================================

export interface ModelMetadata {
  version: string;
  created_at: string;
  training_date?: string;
  description?: string;
  research_only?: boolean;
  datasets?: string[];
  validation_metrics?: {
    accuracy: number;
    f1_score: number;
    precision: number;
    recall: number;
  };
}

export interface ModelWeights {
  weights: number[];
  bias: number;
}

export interface Scaler {
  mean: number[];
  scale: number[];
}

export interface ModelArtifact {
  metadata: ModelMetadata;
  model: ModelWeights;
  scaler: Scaler;
  feature_names: string[];
}

// =============================================================================
// Inference Types
// =============================================================================

export interface FeatureContribution {
  name: string;
  value: number;
  contrib: number;
}

export interface InferenceExplanation {
  top_features: FeatureContribution[];
  summary: string;
}

export interface InferenceRequest {
  document_id: string;
  domain: string;
  candidate_id: string;
  context_before: string;
  context_after: string;
  features?: Record<string, number>;
}

export interface InferenceResponse {
  candidate_id: string;
  score: number;
  probability: number;
  explanation: InferenceExplanation;
  model_version: string;
  threshold_used: number;
  suggest_split: boolean;
}

export interface BatchInferenceRequest {
  candidates: InferenceRequest[];
}

export interface BatchInferenceResponse {
  results: InferenceResponse[];
}

// =============================================================================
// Feedback Types
// =============================================================================

export type UserAction = 'accept' | 'reject' | 'edit';

export interface FeedbackPayload {
  document_id: string;
  candidate_id: string;
  model_version: string;
  features: Record<string, number>;
  probability: number;
  user_action: UserAction;
  ui_context: {
    before_text: string;
    after_text: string;
  };
  user_id: string;
  timestamp: string;
}

// =============================================================================
// Telemetry Types
// =============================================================================

export interface SplitSuggestedEvent {
  event: 'split_suggested';
  document_id: string;
  candidate_id: string;
  model_version: string;
  probability: number;
  threshold: number;
  domain: string;
  features: Record<string, number>;
  timestamp: string;
}

export interface SplitActionEvent {
  event: 'split_action';
  action: UserAction;
  document_id: string;
  candidate_id: string;
  user_id: string;
  model_version: string;
  timestamp: string;
}

export type TelemetryEvent = SplitSuggestedEvent | SplitActionEvent;

// =============================================================================
// Evaluation Results Types (from Final Product)
// =============================================================================

export interface ClassificationReport {
  precision: number;
  recall: number;
  'f1-score': number;
  support: number;
}

export interface DocumentSplitReport {
  report: {
    '0': ClassificationReport;
    '1': ClassificationReport;
    accuracy: number;
    'macro avg': ClassificationReport;
    'weighted avg': ClassificationReport;
  };
  confusion_matrix: [[number, number], [number, number]];
}

export interface DomainThresholdResult {
  n: number;
  frac_orig: number;
  frac_filtered: number;
  mean_prob: number;
}

export interface FilterResults {
  [domain: string]: {
    [threshold: string]: DomainThresholdResult;
  };
}

export interface StressTestResult {
  n: number;
  frac_orig: number;
  frac_filtered: number;
  avg_prob_split: number;
}

export interface StressTestsSummary {
  [testName: string]: StressTestResult;
}

export interface ErrorExample {
  prob_split: number;
  source_file: string;
  text_before: string;
  text_after: string;
  true_label: number;
  pred_label: number;
}

export interface SuppressedExample {
  prob: number;
  source_file: string;
  text_before: string;
  text_after: string;
  reason: string;
}

// =============================================================================
// UI State Types
// =============================================================================

export interface SplitSuggestion {
  id: string;
  documentId: string;
  position: number;
  textBefore: string;
  textAfter: string;
  probability: number;
  threshold: number;
  explanation: InferenceExplanation;
  modelVersion: string;
  status: 'pending' | 'accepted' | 'rejected' | 'edited';
}

export interface MLModelInfo {
  activeVersion: string;
  availableVersions: string[];
  isResearchOnly: boolean;
  lastUpdated: string;
}
