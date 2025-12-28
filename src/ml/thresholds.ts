/**
 * Per-Domain Threshold Configuration
 * 
 * This module provides configurable thresholds for different document domains.
 * Higher thresholds are more conservative (fewer splits suggested).
 * Lower thresholds are more aggressive (more splits suggested).
 */

export interface ThresholdConfig {
  default: number;
  [domain: string]: number | undefined;
}

/**
 * Default threshold configuration based on domain characteristics.
 * 
 * - wiki (0.80): Wikipedia articles have clear structure; be slightly conservative
 * - arXiv (0.90): Academic papers need high precision; very conservative
 * - ocr (0.65): OCR text has noise; be more aggressive to catch boundaries
 * - transcript (0.60): Transcripts lack punctuation; be aggressive
 * - messy (0.70): Messy documents need balanced approach
 * - edgar (0.75): Financial docs; use default conservative threshold
 * - ielts (0.70): Student essays; moderate threshold
 */
export const defaultThresholds: ThresholdConfig = {
  default: 0.75,
  wiki: 0.80,
  arXiv: 0.90,
  arxiv: 0.90, // lowercase alias
  ocr: 0.65,
  transcript: 0.60,
  messy: 0.70,
  edgar: 0.75,
  ielts: 0.70,
  bawe: 0.75,
  student: 0.72,
};

// Current active thresholds (can be updated at runtime)
let activeThresholds: ThresholdConfig = { ...defaultThresholds };

/**
 * Get threshold for a specific domain.
 */
export function getDomainThreshold(domain: string): number {
  const normalizedDomain = domain.toLowerCase().trim();
  return activeThresholds[normalizedDomain] ?? activeThresholds.default;
}

/**
 * Set threshold for a specific domain.
 */
export function setDomainThreshold(domain: string, threshold: number): void {
  if (threshold < 0 || threshold > 1) {
    throw new Error('Threshold must be between 0 and 1');
  }
  const normalizedDomain = domain.toLowerCase().trim();
  activeThresholds[normalizedDomain] = threshold;
}

/**
 * Reset thresholds to defaults.
 */
export function resetThresholds(): void {
  activeThresholds = { ...defaultThresholds };
}

/**
 * Get all active thresholds.
 */
export function getAllThresholds(): ThresholdConfig {
  return { ...activeThresholds };
}

/**
 * Load thresholds from configuration object.
 */
export function loadThresholds(config: Partial<ThresholdConfig>): void {
  activeThresholds = {
    ...defaultThresholds,
    ...config,
  } as ThresholdConfig;
}

/**
 * Threshold presets for different use cases.
 */
export const thresholdPresets = {
  conservative: {
    default: 0.85,
    wiki: 0.90,
    arXiv: 0.95,
    arxiv: 0.95,
    ocr: 0.75,
    transcript: 0.70,
    messy: 0.80,
    edgar: 0.85,
  },
  balanced: defaultThresholds,
  aggressive: {
    default: 0.60,
    wiki: 0.65,
    arXiv: 0.75,
    arxiv: 0.75,
    ocr: 0.50,
    transcript: 0.45,
    messy: 0.55,
    edgar: 0.60,
  },
};

/**
 * Apply a threshold preset.
 */
export function applyPreset(preset: keyof typeof thresholdPresets): void {
  activeThresholds = { ...thresholdPresets[preset] };
}
