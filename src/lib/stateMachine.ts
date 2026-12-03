import type { ActorRole, ComplaintStatus } from '../types/civic';

export interface StatusMetadata {
  code: ComplaintStatus;
  labelEn: string;
  labelHi: string;
  tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger';
  terminal: boolean;
}

export const STATUS_METADATA: Record<ComplaintStatus, StatusMetadata> = {
  draft: { code: 'draft', labelEn: 'Draft', labelHi: 'ड्राफ्ट', tone: 'neutral', terminal: false },
  submitted: { code: 'submitted', labelEn: 'Submitted (NagarFix)', labelHi: 'दर्ज (नगरफिक्स)', tone: 'info', terminal: false },
  under_verification: { code: 'under_verification', labelEn: 'Under Verification', labelHi: 'सत्यापन अधीन', tone: 'info', terminal: false },
  needs_clarification: { code: 'needs_clarification', labelEn: 'Needs Clarification', labelHi: 'स्पष्टीकरण आवश्यक', tone: 'warning', terminal: false },
  verified: { code: 'verified', labelEn: 'Verified', labelHi: 'सत्यापित', tone: 'info', terminal: false },
  assigned: { code: 'assigned', labelEn: 'Assigned Internally', labelHi: 'आंतरिक रूप से आवंटित', tone: 'info', terminal: false },
  forwarding_pending: { code: 'forwarding_pending', labelEn: 'Forwarding Pending', labelHi: 'प्रेषण लंबित', tone: 'warning', terminal: false },
  forwarded: { code: 'forwarded', labelEn: 'Forwarded (Verified)', labelHi: 'प्रेषित (सत्यापित)', tone: 'info', terminal: false },
  authority_acknowledged: { code: 'authority_acknowledged', labelEn: 'Authority Acknowledged', labelHi: 'विभाग द्वारा स्वीकृत', tone: 'info', terminal: false },
  work_in_progress: { code: 'work_in_progress', labelEn: 'Work in Progress', labelHi: 'कार्य प्रगति पर', tone: 'warning', terminal: false },
  resolution_submitted: { code: 'resolution_submitted', labelEn: 'Resolution Submitted', labelHi: 'समाधान प्रस्तुत', tone: 'success', terminal: false },
  awaiting_citizen_confirmation: { code: 'awaiting_citizen_confirmation', labelEn: 'Awaiting Citizen Confirmation', labelHi: 'नागरिक पुष्टि प्रतीक्षित', tone: 'warning', terminal: false },
  resolved: { code: 'resolved', labelEn: 'Citizen Confirmed Resolved', labelHi: 'नागरिक द्वारा पुष्ट समाधान', tone: 'success', terminal: false },
  reopened: { code: 'reopened', labelEn: 'Reopened', labelHi: 'पुनः खोली गई', tone: 'danger', terminal: false },
  rejected: { code: 'rejected', labelEn: 'Rejected', labelHi: 'अस्वीकृत', tone: 'danger', terminal: true },
  duplicate: { code: 'duplicate', labelEn: 'Marked Duplicate', labelHi: 'डुप्लिकेट चिह्नित', tone: 'neutral', terminal: true },
  archived: { code: 'archived', labelEn: 'Archived', labelHi: 'अभिलेखित', tone: 'neutral', terminal: true },
};

const ALLOWED_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  draft: ['submitted'],
  submitted: ['under_verification', 'needs_clarification', 'verified', 'rejected', 'duplicate'],
  under_verification: ['needs_clarification', 'verified', 'assigned', 'rejected', 'duplicate'],
  needs_clarification: ['under_verification', 'rejected', 'archived'],
  verified: ['assigned', 'forwarding_pending', 'work_in_progress', 'rejected', 'duplicate'],
  assigned: ['work_in_progress', 'needs_clarification', 'forwarding_pending', 'resolution_submitted', 'rejected'],
  forwarding_pending: ['forwarded', 'assigned', 'rejected'],
  forwarded: ['authority_acknowledged', 'work_in_progress', 'assigned'],
  authority_acknowledged: ['work_in_progress', 'resolution_submitted'],
  work_in_progress: ['resolution_submitted', 'awaiting_citizen_confirmation', 'needs_clarification'],
  resolution_submitted: ['awaiting_citizen_confirmation', 'resolved', 'reopened'],
  awaiting_citizen_confirmation: ['resolved', 'reopened'],
  resolved: ['reopened', 'archived'],
  reopened: ['under_verification', 'assigned', 'work_in_progress', 'resolution_submitted'],
  rejected: ['archived'],
  duplicate: ['archived'],
  archived: [],
};

export function getAllowedNextStatuses(
  currentStatus: ComplaintStatus,
  role: ActorRole,
  options?: { externalForwardingEnabled?: boolean }
): ComplaintStatus[] {
  const candidates = ALLOWED_TRANSITIONS[currentStatus] ?? [];

  return candidates.filter((next) => {
    if (next === 'forwarded' && !options?.externalForwardingEnabled) {
      return false;
    }

    if (role === 'citizen') {
      if (currentStatus === 'needs_clarification' && next === 'under_verification') return true;
      if (
        ['resolution_submitted', 'awaiting_citizen_confirmation'].includes(currentStatus) &&
        (next === 'resolved' || next === 'reopened')
      ) {
        return true;
      }
      if (currentStatus === 'resolved' && next === 'reopened') return true;
      return false;
    }

    if (role === 'officer' || role === 'supervisor') {
      // Officers cannot mark citizen-confirmed resolved directly or archive
      if (next === 'resolved' || next === 'archived') return false;
      return true;
    }

    if (role === 'district_admin') {
      return true;
    }

    return false;
  });
}

export function validateStateTransition(params: {
  fromStatus: ComplaintStatus;
  toStatus: ComplaintStatus;
  role: ActorRole;
  note?: string;
  resolutionSummary?: string;
  externalForwardingEnabled?: boolean;
  hasVerifiedExternalAck?: boolean;
}): { valid: true } | { valid: false; reason: string } {
  const allowed = getAllowedNextStatuses(params.fromStatus, params.role, {
    externalForwardingEnabled: params.externalForwardingEnabled,
  });

  if (!allowed.includes(params.toStatus)) {
    return {
      valid: false,
      reason: `Role "${params.role}" cannot transition complaint from "${params.fromStatus}" to "${params.toStatus}".`,
    };
  }

  if (!params.note || params.note.trim().length < 3) {
    return {
      valid: false,
      reason: 'A brief explanatory note is required for every state transition.',
    };
  }

  if (
    (params.toStatus === 'resolution_submitted' || params.toStatus === 'awaiting_citizen_confirmation') &&
    (!params.resolutionSummary || params.resolutionSummary.trim().length < 10)
  ) {
    return {
      valid: false,
      reason: 'Resolution evidence description (at least 10 characters) is required before submitting resolution.',
    };
  }

  if (params.toStatus === 'authority_acknowledged' && !params.hasVerifiedExternalAck) {
    return {
      valid: false,
      reason: 'Authority acknowledgement requires verified external delivery acknowledgement evidence.',
    };
  }

  return { valid: true };
}
