/**
 * ML Module Index
 * 
 * Re-exports all ML utilities for convenient imports.
 */

// Types
export * from './types';

// Model artifact and loading
export { 
  paragraphSplitModelArtifact,
  loadModelArtifact,
  validateModelArtifact,
  isResearchOnly,
} from './modelArtifact';

// Scoring and feature extraction
export {
  scoreCandidate,
  generateExplanationSummary,
  infer,
  extractFeatures,
  scoreBatch,
  calibrateProbability,
  type ScoringResult,
  type BatchCandidate,
} from './scorer';

// Thresholds
export {
  getDomainThreshold,
  setDomainThreshold,
  resetThresholds,
  getAllThresholds,
  loadThresholds,
  applyPreset,
  thresholdPresets,
  defaultThresholds,
  type ThresholdConfig,
} from './thresholds';

// Telemetry and feedback
export {
  logSplitSuggested,
  logSplitAction,
  submitFeedback,
  createFeedbackPayload,
  getTelemetrySummary,
  getFeedbackCount,
  shouldTriggerRetrain,
  exportFeedbackForRetraining,
  clearLocalLogs,
} from './telemetry';

// Document analyzer
export {
  analyzeDocument,
  detectDomain,
  type SplitCandidate,
  type AnalysisResult,
  type PatternMatch,
} from './documentAnalyzer';
