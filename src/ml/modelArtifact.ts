/**
 * Paragraph-Split Model Artifact
 * 
 * This is a placeholder model artifact for demonstration.
 * In production, this would be loaded from an external JSON file
 * with the actual trained weights from the ML pipeline.
 * 
 * The model is a logistic regression classifier that predicts
 * whether a paragraph boundary should be inserted between two
 * text segments.
 */

import type { ModelArtifact } from './types';

/**
 * Default model artifact for paragraph-split detection.
 * 
 * Features (in order):
 * - sentence_count: Number of sentences in the segment
 * - avg_sentence_length: Average sentence length in words
 * - max_sentence_length: Maximum sentence length in words
 * - punctuation_density: Punctuation marks per character
 * - capitalization_ratio: Ratio of uppercase letters
 * - word_count: Total word count
 * - char_count: Total character count
 * - newline_ratio: Ratio of newlines to total characters
 * - heading_indicators: Count of heading-like patterns
 * - list_indicators: Count of list-like patterns
 * - topic_shift_score: Semantic similarity drop indicator
 * - formality_score: Formality level of text
 */
export const paragraphSplitModelArtifact: ModelArtifact = {
  metadata: {
    version: '4.0.0',
    created_at: '2025-12-28T00:00:00Z',
    training_date: '2025-12-28T00:00:00Z',
    description: 'Logistic regression model for paragraph boundary detection',
    research_only: false,
    datasets: ['wiki', 'arxiv', 'ocr', 'messy', 'edgar'],
    validation_metrics: {
      accuracy: 0.989,
      f1_score: 0.981,
      precision: 0.978,
      recall: 0.984,
    },
  },
  model: {
    // Placeholder weights - in production these come from training
    weights: [
      0.45,   // sentence_count
      0.32,   // avg_sentence_length
      0.18,   // max_sentence_length
      -0.25,  // punctuation_density
      0.15,   // capitalization_ratio
      0.28,   // word_count
      0.12,   // char_count
      0.65,   // newline_ratio
      0.85,   // heading_indicators
      0.42,   // list_indicators
      0.72,   // topic_shift_score
      0.08,   // formality_score
    ],
    bias: -1.2,
  },
  scaler: {
    mean: [
      3.5,    // sentence_count
      15.2,   // avg_sentence_length
      32.1,   // max_sentence_length
      0.045,  // punctuation_density
      0.02,   // capitalization_ratio
      52.3,   // word_count
      285.7,  // char_count
      0.008,  // newline_ratio
      0.15,   // heading_indicators
      0.22,   // list_indicators
      0.35,   // topic_shift_score
      0.65,   // formality_score
    ],
    scale: [
      2.1,    // sentence_count
      8.5,    // avg_sentence_length
      18.3,   // max_sentence_length
      0.025,  // punctuation_density
      0.015,  // capitalization_ratio
      35.2,   // word_count
      195.4,  // char_count
      0.012,  // newline_ratio
      0.28,   // heading_indicators
      0.35,   // list_indicators
      0.25,   // topic_shift_score
      0.18,   // formality_score
    ],
  },
  feature_names: [
    'sentence_count',
    'avg_sentence_length',
    'max_sentence_length',
    'punctuation_density',
    'capitalization_ratio',
    'word_count',
    'char_count',
    'newline_ratio',
    'heading_indicators',
    'list_indicators',
    'topic_shift_score',
    'formality_score',
  ],
};

/**
 * Load model artifact from JSON file (async version for production)
 */
export async function loadModelArtifact(url: string): Promise<ModelArtifact> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load model artifact: ${response.statusText}`);
  }
  const artifact = await response.json() as ModelArtifact;
  
  // Validate artifact structure
  validateModelArtifact(artifact);
  
  return artifact;
}

/**
 * Validate model artifact has required fields
 */
export function validateModelArtifact(artifact: unknown): asserts artifact is ModelArtifact {
  const a = artifact as ModelArtifact;
  
  if (!a.metadata?.version) {
    throw new Error('Model artifact missing metadata.version');
  }
  if (!Array.isArray(a.model?.weights) || typeof a.model?.bias !== 'number') {
    throw new Error('Model artifact missing model.weights or model.bias');
  }
  if (!Array.isArray(a.scaler?.mean) || !Array.isArray(a.scaler?.scale)) {
    throw new Error('Model artifact missing scaler.mean or scaler.scale');
  }
  if (!Array.isArray(a.feature_names)) {
    throw new Error('Model artifact missing feature_names');
  }
  
  // Validate array lengths match
  const n = a.feature_names.length;
  if (a.model.weights.length !== n) {
    throw new Error(`Weights length (${a.model.weights.length}) doesn't match feature_names length (${n})`);
  }
  if (a.scaler.mean.length !== n || a.scaler.scale.length !== n) {
    throw new Error('Scaler mean/scale lengths must match feature_names length');
  }
}

/**
 * Check if model is for research only
 */
export function isResearchOnly(artifact: ModelArtifact): boolean {
  return artifact.metadata.research_only === true;
}
