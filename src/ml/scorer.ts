/**
 * ML Scoring Utilities for Paragraph-Split Model
 * 
 * This module provides the scoring function and feature extraction
 * utilities for the logistic regression paragraph-split model.
 * 
 * The same code can run in browser (edge inference) or Node.js (server-side).
 */

import type {
  ModelArtifact,
  FeatureContribution,
  InferenceExplanation,
  InferenceResponse,
} from './types';
import { getDomainThreshold } from './thresholds';

// =============================================================================
// Scoring Function
// =============================================================================

export interface ScoringResult {
  z: number;
  probability: number;
  top_features: FeatureContribution[];
  model_version: string;
}

/**
 * Score a candidate boundary using the logistic regression model.
 * 
 * @param featuresMap - Map of feature names to raw values
 * @param artifact - The model artifact with weights, bias, and scaler
 * @returns Scoring result with probability and feature contributions
 */
export function scoreCandidate(
  featuresMap: Record<string, number>,
  artifact: ModelArtifact
): ScoringResult {
  const names = artifact.feature_names;
  const weights = artifact.model.weights;
  const bias = artifact.model.bias;
  const mean = artifact.scaler.mean;
  const scale = artifact.scaler.scale;

  // Build feature vector in artifact order with standardization
  const x: number[] = names.map((n, i) => {
    const raw = featuresMap[n] ?? 0;
    // Standardize with saved mean/scale (if scale==0 fallback to centered only)
    const s = scale[i] && scale[i] !== 0 
      ? (raw - mean[i]) / scale[i] 
      : (raw - mean[i]);
    return s;
  });

  // Compute dot product: z = bias + sum(x[i] * weights[i])
  let z = bias;
  for (let i = 0; i < x.length; i++) {
    z += x[i] * weights[i];
  }

  // Logistic (sigmoid) probability
  const probability = 1 / (1 + Math.exp(-z));

  // Compute feature contributions for explainability
  const contribs: FeatureContribution[] = x.map((xi, i) => ({
    name: names[i],
    value: featuresMap[names[i]] ?? 0,
    contrib: xi * weights[i],
  }));

  // Sort by absolute contribution (descending)
  contribs.sort((a, b) => Math.abs(b.contrib) - Math.abs(a.contrib));
  const top_features = contribs.slice(0, 5);

  return {
    z,
    probability,
    top_features,
    model_version: artifact.metadata.version,
  };
}

/**
 * Generate a human-readable explanation summary from top features.
 */
export function generateExplanationSummary(
  topFeatures: FeatureContribution[],
  probability: number
): string {
  if (topFeatures.length === 0) {
    return 'No significant features detected.';
  }

  const confidence = probability >= 0.8 ? 'strong' : probability >= 0.6 ? 'moderate' : 'weak';
  
  const featureDescriptions: Record<string, string> = {
    sentence_count: 'sentence count',
    avg_sentence_length: 'average sentence length',
    max_sentence_length: 'long sentence',
    punctuation_density: 'punctuation pattern',
    capitalization_ratio: 'capitalization',
    word_count: 'word count',
    char_count: 'text length',
    newline_ratio: 'line breaks',
    heading_indicators: 'heading-like text',
    list_indicators: 'list patterns',
    topic_shift_score: 'topic shift',
    formality_score: 'formality level',
  };

  const topTwo = topFeatures.slice(0, 2).map(f => 
    featureDescriptions[f.name] || f.name
  );

  if (probability >= 0.5) {
    return `Model indicates ${confidence} evidence of a boundary; ${topTwo.join(' and ')} suggest a split.`;
  } else {
    return `Model indicates ${confidence} evidence against splitting; ${topTwo.join(' and ')} suggest continuity.`;
  }
}

/**
 * Full inference with threshold comparison and explanation.
 */
export function infer(
  candidateId: string,
  featuresMap: Record<string, number>,
  artifact: ModelArtifact,
  domain: string
): InferenceResponse {
  const result = scoreCandidate(featuresMap, artifact);
  const threshold = getDomainThreshold(domain);
  
  const explanation: InferenceExplanation = {
    top_features: result.top_features,
    summary: generateExplanationSummary(result.top_features, result.probability),
  };

  return {
    candidate_id: candidateId,
    score: result.z,
    probability: result.probability,
    explanation,
    model_version: result.model_version,
    threshold_used: threshold,
    suggest_split: result.probability >= threshold,
  };
}

// =============================================================================
// Feature Extraction
// =============================================================================

/**
 * Extract features from text segments for scoring.
 * 
 * This provides feature parity with the Python training pipeline.
 * All features are computed using the same logic as training.
 */
export function extractFeatures(
  textBefore: string,
  textAfter: string
): Record<string, number> {
  const combined = textBefore + ' ' + textAfter;
  
  // Sentence detection (simple heuristic)
  const sentences = combined.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const sentenceCount = sentences.length;
  
  // Word detection
  const words = combined.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  
  // Sentence lengths
  const sentenceLengths = sentences.map(s => 
    s.split(/\s+/).filter(w => w.length > 0).length
  );
  const avgSentenceLength = sentenceLengths.length > 0
    ? sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length
    : 0;
  const maxSentenceLength = sentenceLengths.length > 0
    ? Math.max(...sentenceLengths)
    : 0;

  // Character counts
  const charCount = combined.length;
  
  // Punctuation density
  const punctuationCount = (combined.match(/[.,;:!?'"()\-–—]/g) || []).length;
  const punctuationDensity = charCount > 0 ? punctuationCount / charCount : 0;
  
  // Capitalization ratio
  const upperCount = (combined.match(/[A-Z]/g) || []).length;
  const letterCount = (combined.match(/[a-zA-Z]/g) || []).length;
  const capitalizationRatio = letterCount > 0 ? upperCount / letterCount : 0;
  
  // Newline ratio
  const newlineCount = (combined.match(/\n/g) || []).length;
  const newlineRatio = charCount > 0 ? newlineCount / charCount : 0;
  
  // Heading indicators (lines starting with #, all caps lines, etc.)
  const lines = combined.split('\n');
  const headingIndicators = lines.filter(line => {
    const trimmed = line.trim();
    return (
      trimmed.startsWith('#') ||
      (trimmed.length > 3 && trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed))
    );
  }).length;
  
  // List indicators (lines starting with -, *, numbers, etc.)
  const listIndicators = lines.filter(line => {
    const trimmed = line.trim();
    return /^[-*•]\s|^\d+[.)]\s|^[a-z][.)]\s/i.test(trimmed);
  }).length;
  
  // Topic shift score (simplified: based on vocabulary overlap)
  const wordsBefore = new Set(textBefore.toLowerCase().split(/\s+/).filter(w => w.length > 2));
  const wordsAfter = new Set(textAfter.toLowerCase().split(/\s+/).filter(w => w.length > 2));
  const intersection = [...wordsBefore].filter(w => wordsAfter.has(w));
  const union = new Set([...wordsBefore, ...wordsAfter]);
  const topicShiftScore = union.size > 0 
    ? 1 - (intersection.length / union.size) 
    : 0.5;
  
  // Formality score (simplified: based on avg word length and sentence length)
  const avgWordLength = wordCount > 0
    ? words.reduce((sum, w) => sum + w.length, 0) / wordCount
    : 0;
  const formalityScore = Math.min(1, (avgWordLength - 3) / 5);

  return {
    sentence_count: sentenceCount,
    avg_sentence_length: avgSentenceLength,
    max_sentence_length: maxSentenceLength,
    punctuation_density: punctuationDensity,
    capitalization_ratio: capitalizationRatio,
    word_count: wordCount,
    char_count: charCount,
    newline_ratio: newlineRatio,
    heading_indicators: headingIndicators,
    list_indicators: listIndicators,
    topic_shift_score: topicShiftScore,
    formality_score: formalityScore,
  };
}

// =============================================================================
// Batch Processing
// =============================================================================

export interface BatchCandidate {
  id: string;
  textBefore: string;
  textAfter: string;
  domain: string;
}

/**
 * Score multiple candidates in batch.
 */
export function scoreBatch(
  candidates: BatchCandidate[],
  artifact: ModelArtifact
): InferenceResponse[] {
  return candidates.map(candidate => {
    const features = extractFeatures(candidate.textBefore, candidate.textAfter);
    return infer(candidate.id, features, artifact, candidate.domain);
  });
}

// =============================================================================
// Calibration Utilities
// =============================================================================

/**
 * Apply Platt scaling for probability calibration.
 * 
 * @param probability - Raw model probability
 * @param a - Platt scaling parameter A
 * @param b - Platt scaling parameter B
 * @returns Calibrated probability
 */
export function calibrateProbability(
  probability: number,
  a: number = 1,
  b: number = 0
): number {
  // Platt scaling: P_calibrated = 1 / (1 + exp(a * log_odds + b))
  const logOdds = Math.log(probability / (1 - probability + 1e-10));
  return 1 / (1 + Math.exp(a * logOdds + b));
}
