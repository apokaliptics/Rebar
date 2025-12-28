/**
 * Document Analyzer - ML-Powered Structure Detection
 * 
 * This module analyzes document content using the paragraph-split ML model
 * to detect structure and generate actionable transformations.
 */

import type { Transformation, StructureNode } from '../App';
import {
  paragraphSplitModelArtifact,
  scoreCandidate,
  extractFeatures,
  getDomainThreshold,
  generateExplanationSummary,
} from './index';

// =============================================================================
// Types
// =============================================================================

export interface SplitCandidate {
  id: string;
  position: number;
  textBefore: string;
  textAfter: string;
  probability: number;
  features: Record<string, number>;
  explanation: string;
}

export interface AnalysisResult {
  splitCandidates: SplitCandidate[];
  detectedStructure: StructureNode[];
  transformations: Transformation[];
  domain: string;
}

export interface PatternMatch {
  type: 'list' | 'date' | 'currency' | 'heading' | 'table' | 'citation';
  start: number;
  end: number;
  text: string;
  confidence: number;
}

// =============================================================================
// Document Analysis
// =============================================================================

/**
 * Analyze document content and generate ML-powered transformations.
 */
export function analyzeDocument(
  content: string,
  domain: string = 'default'
): AnalysisResult {
  const splitCandidates = findSplitCandidates(content, domain);
  const patterns = detectPatterns(content);
  const detectedStructure = buildStructureTree(content, splitCandidates, patterns);
  const transformations = generateTransformations(content, splitCandidates, patterns);

  return {
    splitCandidates,
    detectedStructure,
    transformations,
    domain,
  };
}

/**
 * Find potential paragraph split points using ML model.
 */
function findSplitCandidates(content: string, domain: string): SplitCandidate[] {
  const candidates: SplitCandidate[] = [];
  const threshold = getDomainThreshold(domain);
  const artifact = paragraphSplitModelArtifact;

  // Split content into sentences for analysis
  const sentences = splitIntoSentences(content);
  
  // Analyze each potential boundary between sentences
  for (let i = 0; i < sentences.length - 1; i++) {
    const textBefore = sentences.slice(Math.max(0, i - 2), i + 1).join(' ');
    const textAfter = sentences.slice(i + 1, Math.min(sentences.length, i + 4)).join(' ');
    
    if (textBefore.trim().length < 10 || textAfter.trim().length < 10) {
      continue; // Skip very short segments
    }

    const features = extractFeatures(textBefore, textAfter);
    const result = scoreCandidate(features, artifact);
    
    // Calculate position in original content
    const position = findPositionAfterSentence(content, sentences, i);

    if (result.probability >= threshold * 0.7) { // Include candidates near threshold for review
      candidates.push({
        id: `split-${i}`,
        position,
        textBefore: textBefore.slice(-100), // Last 100 chars
        textAfter: textAfter.slice(0, 100),  // First 100 chars
        probability: result.probability,
        features,
        explanation: generateExplanationSummary(result.top_features, result.probability),
      });
    }
  }

  // Sort by probability descending
  return candidates.sort((a, b) => b.probability - a.probability);
}

/**
 * Split text into sentences.
 */
function splitIntoSentences(content: string): string[] {
  // Split on sentence-ending punctuation followed by space or newline
  return content
    .split(/(?<=[.!?])\s+/)
    .filter(s => s.trim().length > 0);
}

/**
 * Find the position in content after a specific sentence.
 */
function findPositionAfterSentence(content: string, sentences: string[], index: number): number {
  let pos = 0;
  for (let i = 0; i <= index; i++) {
    const idx = content.indexOf(sentences[i], pos);
    if (idx !== -1) {
      pos = idx + sentences[i].length;
    }
  }
  return pos;
}

// =============================================================================
// Pattern Detection
// =============================================================================

/**
 * Detect common patterns in document content.
 */
function detectPatterns(content: string): PatternMatch[] {
  const patterns: PatternMatch[] = [];

  // Detect inline numbered lists: (1) ... (2) ... or 1) ... 2) ...
  const inlineListRegex = /\(?\d+\)[^()\n]{5,}(?=\(?\d+\))/g;
  let match;
  while ((match = inlineListRegex.exec(content)) !== null) {
    patterns.push({
      type: 'list',
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
      confidence: 0.9,
    });
  }

  // Detect dates and timestamps
  const dateRegex = /\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2}(?::\d{2})?)?/g;
  while ((match = dateRegex.exec(content)) !== null) {
    patterns.push({
      type: 'date',
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
      confidence: 0.95,
    });
  }

  // Detect currency values
  const currencyRegex = /\$[\d,]+(?:\.\d{2})?/g;
  while ((match = currencyRegex.exec(content)) !== null) {
    patterns.push({
      type: 'currency',
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
      confidence: 0.95,
    });
  }

  // Detect headings (lines that look like titles)
  const lines = content.split('\n');
  let pos = 0;
  for (const line of lines) {
    const trimmed = line.trim();
    if (
      trimmed.length > 0 &&
      trimmed.length < 80 &&
      !trimmed.endsWith('.') &&
      !trimmed.endsWith(',') &&
      (trimmed.startsWith('#') || 
       /^[A-Z][A-Za-z\s]+$/.test(trimmed) ||
       trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed))
    ) {
      patterns.push({
        type: 'heading',
        start: pos,
        end: pos + line.length,
        text: trimmed,
        confidence: 0.8,
      });
    }
    pos += line.length + 1; // +1 for newline
  }

  // Detect table-like structures (lines with consistent delimiters)
  const tableRowRegex = /^.+[|,\t].+[|,\t].+$/gm;
  while ((match = tableRowRegex.exec(content)) !== null) {
    patterns.push({
      type: 'table',
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
      confidence: 0.75,
    });
  }

  // Detect citations/references
  const citationRegex = /\([A-Z][a-z]+(?:\s+(?:et\s+al\.?|&|and)\s+[A-Z][a-z]+)?,?\s*\d{4}\)/g;
  while ((match = citationRegex.exec(content)) !== null) {
    patterns.push({
      type: 'citation',
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
      confidence: 0.85,
    });
  }

  return patterns;
}

// =============================================================================
// Structure Tree Building
// =============================================================================

/**
 * Build a structure tree from detected patterns and split candidates.
 */
function buildStructureTree(
  content: string,
  splitCandidates: SplitCandidate[],
  patterns: PatternMatch[]
): StructureNode[] {
  const headings = patterns.filter(p => p.type === 'heading');
  const threshold = getDomainThreshold('default');
  const confirmedSplits = splitCandidates.filter(c => c.probability >= threshold);

  // Build sections based on headings
  const sections: StructureNode[] = [];
  
  if (headings.length > 0) {
    // First heading is the title
    const titleHeading = headings[0];
    
    for (let i = 0; i < headings.length; i++) {
      const heading = headings[i];
      const nextHeading = headings[i + 1];
      const sectionEnd = nextHeading ? nextHeading.start - 1 : content.length;
      
      const nodeType = i === 0 ? 'Heading' : 'Section';
      sections.push({
        id: `detected-${nodeType.toLowerCase()}-${i}`,
        type: nodeType,
        label: heading.text.replace(/^#+\s*/, ''),
        start: heading.start,
        end: sectionEnd,
      });
    }
  } else {
    // No headings found - create sections based on ML splits
    let lastPos = 0;
    confirmedSplits.forEach((split, i) => {
      if (split.position > lastPos + 50) { // Minimum section size
        sections.push({
          id: `detected-section-${i}`,
          type: 'Section',
          label: `Section ${i + 1}`,
          start: lastPos,
          end: split.position,
        });
        lastPos = split.position;
      }
    });
    
    // Add final section
    if (lastPos < content.length) {
      sections.push({
        id: `detected-section-final`,
        type: 'Section',
        label: `Section ${sections.length + 1}`,
        start: lastPos,
        end: content.length,
      });
    }
  }

  return [{
    id: 'doc',
    type: 'Document',
    label: 'Document',
    start: 0,
    end: content.length,
    children: sections.length > 0 ? sections : undefined,
  }];
}

// =============================================================================
// Transformation Generation
// =============================================================================

/**
 * Generate transformations from detected patterns and ML analysis.
 */
function generateTransformations(
  content: string,
  splitCandidates: SplitCandidate[],
  patterns: PatternMatch[]
): Transformation[] {
  const transformations: Transformation[] = [];
  let idCounter = 1;

  const threshold = getDomainThreshold('default');

  // Generate paragraph split transformations from ML
  const topSplits = splitCandidates
    .filter(c => c.probability >= threshold * 0.8)
    .slice(0, 5); // Top 5 candidates

  for (const split of topSplits) {
    const confidence = split.probability >= threshold ? 'high' 
      : split.probability >= threshold * 0.9 ? 'medium' 
      : 'ambiguous';

    transformations.push({
      id: `ml-split-${idCounter++}`,
      title: `Split paragraph · ${Math.round(split.probability * 100)}% confidence`,
      changeDescription: `Insert paragraph break after: "${split.textBefore.slice(-40)}..."`,
      reason: split.explanation,
      nodeId: split.id,
      type: 'structure',
      enabled: confidence === 'high',
      confidence,
      scope: 'section',
      apply: createSplitApplyFn(content, split.position),
    });
  }

  // Generate list transformations
  const listPatterns = patterns.filter(p => p.type === 'list');
  if (listPatterns.length >= 2) {
    // Found inline list pattern
    const listText = findFullInlineList(content, listPatterns[0].start);
    if (listText) {
      transformations.push({
        id: `pattern-list-${idCounter++}`,
        title: 'Convert inline list → structured list',
        changeDescription: 'Format numbered items (1), (2)... as proper list elements',
        reason: 'Detected inline numbered list pattern; restructuring improves readability',
        nodeId: 'list-detection',
        type: 'structure',
        enabled: true,
        confidence: 'high',
        scope: 'section',
        apply: createListApplyFn(listText),
      });
    }
  }

  // Generate date/time transformations
  const datePatterns = patterns.filter(p => p.type === 'date' && p.text.includes(' '));
  if (datePatterns.length > 0) {
    transformations.push({
      id: `pattern-date-${idCounter++}`,
      title: 'Split DateTime → Date | Time',
      changeDescription: `Separate ${datePatterns.length} timestamp(s) into distinct date and time fields`,
      reason: 'ISO format timestamps detected; separation improves data normalization',
      nodeId: 'date-detection',
      type: 'extraction',
      enabled: true,
      confidence: 'high',
      scope: 'document',
      apply: (text: string) => {
        return text.replace(/(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}(?::\d{2})?)/g, '$1 | $2');
      },
    });
  }

  // Generate currency extraction transformations
  const currencyPatterns = patterns.filter(p => p.type === 'currency');
  if (currencyPatterns.length >= 2) {
    transformations.push({
      id: `pattern-currency-${idCounter++}`,
      title: 'Extract currency values → data fields',
      changeDescription: `Tag ${currencyPatterns.length} monetary value(s) for structured export`,
      reason: 'Consistent currency format enables financial data extraction',
      nodeId: 'currency-detection',
      type: 'extraction',
      enabled: false, // Disabled by default - user review needed
      confidence: 'medium',
      scope: 'document',
      apply: (text: string) => {
        return text.replace(/(\$[\d,]+(?:\.\d{2})?)/g, '[CURRENCY:$1]');
      },
    });
  }

  // Detect run-on paragraphs (long paragraphs with multiple sentences)
  const paragraphs = content.split(/\n\s*\n/);
  for (let i = 0; i < paragraphs.length; i++) {
    const para = paragraphs[i];
    const sentences = para.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 0);
    
    if (sentences.length >= 4 && para.length > 300) {
      transformations.push({
        id: `pattern-runon-${idCounter++}`,
        title: 'Split run-on paragraph',
        changeDescription: `Break ${sentences.length}-sentence paragraph into smaller blocks`,
        reason: 'Long paragraph with multiple distinct ideas detected; splitting improves readability',
        nodeId: `para-${i}`,
        type: 'structure',
        enabled: false,
        confidence: 'medium',
        scope: 'section',
        apply: createRunOnSplitFn(para, sentences),
      });
    }
  }

  // Detect citation patterns
  const citationPatterns = patterns.filter(p => p.type === 'citation');
  if (citationPatterns.length >= 3) {
    transformations.push({
      id: `pattern-citation-${idCounter++}`,
      title: 'Extract inline citations → references',
      changeDescription: `Convert ${citationPatterns.length} inline citation(s) to structured reference format`,
      reason: 'Academic citation pattern detected; extraction enables reference management',
      nodeId: 'citation-detection',
      type: 'extraction',
      enabled: false,
      confidence: 'ambiguous',
      scope: 'document',
      apply: (text: string) => {
        return text.replace(
          /\(([A-Z][a-z]+(?:\s+(?:et\s+al\.?|&|and)\s+[A-Z][a-z]+)?),?\s*(\d{4})\)/g,
          '[REF:$1, $2]'
        );
      },
    });
  }

  return transformations;
}

// =============================================================================
// Helper Functions for Apply Functions
// =============================================================================

function createSplitApplyFn(content: string, position: number): (text: string) => string {
  // Find the actual text around the position to create a reliable replacement
  const before = content.slice(Math.max(0, position - 50), position);
  const after = content.slice(position, position + 50);
  
  // Find a sentence boundary near the position
  const sentenceEnd = before.match(/[.!?]\s*$/);
  
  return (text: string) => {
    if (sentenceEnd) {
      // Insert paragraph break after sentence
      const searchPattern = before.slice(-30) + after.slice(0, 30);
      const insertPoint = before.slice(-30) + '\n\n' + after.slice(0, 30);
      return text.replace(searchPattern, insertPoint);
    }
    return text;
  };
}

function findFullInlineList(content: string, startPos: number): string | null {
  // Find the full extent of an inline list like "(1) ... (2) ... (3) ..."
  const afterStart = content.slice(startPos);
  const match = afterStart.match(/^(\(\d+\)[^()]+)+/);
  if (match) {
    return match[0];
  }
  return null;
}

function createListApplyFn(listText: string): (text: string) => string {
  return (content: string) => {
    // Parse the inline list and convert to structured format
    const items = listText.match(/\(\d+\)\s*([^()]+?)(?=\(\d+\)|$)/g);
    if (!items) return content;

    const structured = items.map((item, i) => {
      const text = item.replace(/^\(\d+\)\s*/, '').trim();
      return `${i + 1}. ${text}`;
    }).join('\n');

    return content.replace(listText, '\n' + structured);
  };
}

function createRunOnSplitFn(paragraph: string, sentences: string[]): (text: string) => string {
  return (content: string) => {
    // Split into groups of 2-3 sentences
    const groups: string[] = [];
    for (let i = 0; i < sentences.length; i += 2) {
      groups.push(sentences.slice(i, i + 2).join(' '));
    }
    const newParagraph = groups.join('\n\n');
    return content.replace(paragraph, newParagraph);
  };
}

// =============================================================================
// Domain Detection
// =============================================================================

/**
 * Auto-detect document domain based on content characteristics.
 */
export function detectDomain(content: string): string {
  const lowerContent = content.toLowerCase();
  
  // Check for arXiv/academic patterns
  if (
    lowerContent.includes('abstract') &&
    (lowerContent.includes('theorem') || 
     lowerContent.includes('references') ||
     lowerContent.includes('et al'))
  ) {
    return 'arxiv';
  }

  // Check for Wikipedia patterns
  if (
    lowerContent.includes('[[') ||
    lowerContent.includes('{{') ||
    lowerContent.includes('== ')
  ) {
    return 'wiki';
  }

  // Check for financial/EDGAR patterns
  if (
    (content.match(/\$[\d,]+/g) || []).length > 5 ||
    lowerContent.includes('fiscal year') ||
    lowerContent.includes('securities')
  ) {
    return 'edgar';
  }

  // Check for OCR artifacts
  if (
    (content.match(/[Il1|]{3,}/g) || []).length > 2 ||
    (content.match(/\s{3,}/g) || []).length > 10
  ) {
    return 'ocr';
  }

  // Check for transcript patterns
  if (
    (content.match(/^[A-Z][A-Z\s]+:/gm) || []).length > 3 ||
    lowerContent.includes('speaker')
  ) {
    return 'transcript';
  }

  return 'default';
}
