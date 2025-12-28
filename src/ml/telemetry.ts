/**
 * Telemetry and Feedback Service
 * 
 * This module handles logging of ML suggestions and user feedback
 * for analysis and model retraining.
 */

import type {
  FeedbackPayload,
  TelemetryEvent,
  SplitSuggestedEvent,
  SplitActionEvent,
  UserAction,
} from './types';

// Check if we're in production mode
const isProduction = typeof window !== 'undefined' && 
  (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1');

// =============================================================================
// Event Storage (in-memory for demo; use persistent store in production)
// =============================================================================

const telemetryLog: TelemetryEvent[] = [];
const feedbackLog: FeedbackPayload[] = [];

// =============================================================================
// Telemetry Functions
// =============================================================================

/**
 * Log a split suggestion event.
 */
export function logSplitSuggested(
  documentId: string,
  candidateId: string,
  modelVersion: string,
  probability: number,
  threshold: number,
  domain: string,
  features: Record<string, number>
): void {
  const event: SplitSuggestedEvent = {
    event: 'split_suggested',
    document_id: documentId,
    candidate_id: candidateId,
    model_version: modelVersion,
    probability,
    threshold,
    domain,
    features,
    timestamp: new Date().toISOString(),
  };
  
  telemetryLog.push(event);
  
  // In production, send to telemetry endpoint
  if (isProduction) {
    sendTelemetry(event).catch(console.error);
  }
}

/**
 * Log a user action on a split suggestion.
 */
export function logSplitAction(
  action: UserAction,
  documentId: string,
  candidateId: string,
  userId: string,
  modelVersion: string
): void {
  const event: SplitActionEvent = {
    event: 'split_action',
    action,
    document_id: documentId,
    candidate_id: candidateId,
    user_id: userId,
    model_version: modelVersion,
    timestamp: new Date().toISOString(),
  };
  
  telemetryLog.push(event);
  
  // In production, send to telemetry endpoint
  if (isProduction) {
    sendTelemetry(event).catch(console.error);
  }
}

/**
 * Send telemetry event to backend.
 */
async function sendTelemetry(event: TelemetryEvent): Promise<void> {
  try {
    await fetch('/api/v1/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    });
  } catch (error) {
    console.error('Failed to send telemetry:', error);
  }
}

// =============================================================================
// Feedback Functions
// =============================================================================

/**
 * Submit user feedback for a split suggestion.
 */
export function submitFeedback(payload: FeedbackPayload): void {
  feedbackLog.push(payload);
  
  // In production, send to feedback endpoint
  if (isProduction) {
    sendFeedback(payload).catch(console.error);
  }
}

/**
 * Create a feedback payload helper.
 */
export function createFeedbackPayload(
  documentId: string,
  candidateId: string,
  modelVersion: string,
  features: Record<string, number>,
  probability: number,
  userAction: UserAction,
  beforeText: string,
  afterText: string,
  userId: string
): FeedbackPayload {
  return {
    document_id: documentId,
    candidate_id: candidateId,
    model_version: modelVersion,
    features,
    probability,
    user_action: userAction,
    ui_context: {
      before_text: beforeText,
      after_text: afterText,
    },
    user_id: userId,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Send feedback to backend.
 */
async function sendFeedback(payload: FeedbackPayload): Promise<void> {
  try {
    await fetch('/api/v1/feedback/paragraph_split', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    console.error('Failed to send feedback:', error);
  }
}

// =============================================================================
// Analytics Functions
// =============================================================================

/**
 * Get telemetry summary statistics.
 */
export function getTelemetrySummary(): {
  totalSuggestions: number;
  totalActions: number;
  acceptRate: number;
  rejectRate: number;
  editRate: number;
} {
  const suggestions = telemetryLog.filter(e => e.event === 'split_suggested');
  const actions = telemetryLog.filter(e => e.event === 'split_action') as SplitActionEvent[];
  
  const accepts = actions.filter(a => a.action === 'accept').length;
  const rejects = actions.filter(a => a.action === 'reject').length;
  const edits = actions.filter(a => a.action === 'edit').length;
  const total = actions.length || 1; // Prevent division by zero
  
  return {
    totalSuggestions: suggestions.length,
    totalActions: actions.length,
    acceptRate: accepts / total,
    rejectRate: rejects / total,
    editRate: edits / total,
  };
}

/**
 * Get feedback count for retraining trigger check.
 */
export function getFeedbackCount(): number {
  return feedbackLog.length;
}

/**
 * Check if retraining should be triggered.
 */
export function shouldTriggerRetrain(threshold: number = 2000): boolean {
  return feedbackLog.length >= threshold;
}

/**
 * Export feedback for retraining (returns copy of data).
 */
export function exportFeedbackForRetraining(): FeedbackPayload[] {
  return [...feedbackLog];
}

/**
 * Clear local logs (after successful export to backend).
 */
export function clearLocalLogs(): void {
  telemetryLog.length = 0;
  feedbackLog.length = 0;
}
