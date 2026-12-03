import type { Complaint, EscalationRecord } from '../types/civic';
import { getDepartmentById } from './jabalpur';

export interface OverdueEvaluation {
  complaintId: string;
  referenceCode: string;
  departmentId: string;
  reason: string;
  recommendedLevel: EscalationRecord['level'];
  hoursElapsed: number;
  targetHours: number;
}

export function evaluateOverdueComplaints(
  complaints: Complaint[],
  existingEscalations: EscalationRecord[],
  nowMs = Date.now()
): OverdueEvaluation[] {
  const results: OverdueEvaluation[] = [];

  for (const complaint of complaints) {
    if (['resolved', 'rejected', 'duplicate', 'archived'].includes(complaint.status)) {
      continue;
    }

    const dept = getDepartmentById(complaint.assignedDepartmentId || complaint.suggestedDepartmentId);
    const createdMs = Date.parse(complaint.createdAt);
    if (Number.isNaN(createdMs)) continue;

    const hoursElapsed = Math.floor((nowMs - createdMs) / (1000 * 60 * 60));

    const isUnverified = ['submitted', 'under_verification'].includes(complaint.status);
    const targetHours = isUnverified ? dept.slaVerificationHours : dept.slaResolutionHours;

    if (hoursElapsed <= targetHours) continue;

    const alreadyEscalated = existingEscalations.some(
      (e) =>
        e.complaintId === complaint.id &&
        e.level === (isUnverified ? 'department_supervisor' : 'district_admin')
    );
    if (alreadyEscalated) continue;

    results.push({
      complaintId: complaint.id,
      referenceCode: complaint.referenceCode,
      departmentId: dept.id,
      reason: isUnverified
        ? `Verification SLA target (${targetHours}h) exceeded (${hoursElapsed}h elapsed).`
        : `Department resolution target (${targetHours}h) exceeded (${hoursElapsed}h elapsed).`,
      recommendedLevel: isUnverified ? 'department_supervisor' : 'district_admin',
      hoursElapsed,
      targetHours,
    });
  }

  return results;
}
