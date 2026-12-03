import type { Complaint, GovIntegrationDossier } from '../types/civic.js';
import { getCategoryBySlug } from './categories.js';
import { getDepartmentById } from './jabalpur.js';

export function prepareManualOfficialReport(
  complaint: Complaint,
  automatedForwardingEnabled = false
): GovIntegrationDossier {
  const category = getCategoryBySlug(complaint.categorySlug);
  const dept = getDepartmentById(complaint.assignedDepartmentId || complaint.suggestedDepartmentId);
  const locationParts = [
    complaint.road,
    complaint.landmark ? `Near ${complaint.landmark}` : '',
    complaint.locality,
    complaint.ward,
    complaint.city,
  ].filter(Boolean);

  return {
    nagarFixReference: complaint.referenceCode,
    generatedAt: new Date().toISOString(),
    category: category?.nameEn ?? complaint.categorySlug,
    subject: complaint.subject,
    description: complaint.description,
    locationSummary: locationParts.join(', '),
    suggestedDepartment: dept.nameEn,
    officialChannelName: dept.officialChannelName ?? 'MP CM Helpline 181',
    officialChannelUrl: dept.officialChannelUrl ?? 'https://cmhelpline.mp.gov.in/',
    automatedForwardingEnabled,
    disclosure: automatedForwardingEnabled
      ? 'Authorized external forwarding adapter is enabled.'
      : 'External government forwarding is currently disabled. Submitting on NagarFix does NOT automatically register a complaint on an external government portal—please use this prepared dossier to submit manually if desired.',
  };
}

export function formatDossierAsText(dossier: GovIntegrationDossier): string {
  return [
    `NAGARFIX CIVIC ISSUE DOSSIER (For Manual Official Submission)`,
    `NagarFix Reference: ${dossier.nagarFixReference}`,
    `Generated: ${dossier.generatedAt}`,
    `Category: ${dossier.category}`,
    `Suggested Authority: ${dossier.suggestedDepartment}`,
    `Recommended Official Channel: ${dossier.officialChannelName} (${dossier.officialChannelUrl})`,
    `Location: ${dossier.locationSummary}`,
    `Subject: ${dossier.subject}`,
    `Description:`,
    dossier.description,
    ``,
    `Note: ${dossier.disclosure}`,
  ].join('\n');
}
