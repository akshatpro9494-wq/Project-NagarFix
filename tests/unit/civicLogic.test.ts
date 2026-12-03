import test from 'node:test';
import assert from 'node:assert/strict';
import { CIVIC_CATEGORIES, getCategoryBySlug } from '../../src/lib/categories';
import { evaluateOverdueComplaints } from '../../src/lib/escalation';
import { formatDossierAsText, prepareManualOfficialReport } from '../../src/lib/govIntegration';
import { JABALPUR_DEPARTMENTS, JABALPUR_LOCALITIES } from '../../src/lib/jabalpur';
import {
  findPotentialDuplicates,
  generalizeCoordinates,
  toPublicIssue,
} from '../../src/lib/redaction';
import { assessUrgencySuggestion, suggestDepartmentRouting } from '../../src/lib/routing';
import { getAllowedNextStatuses, validateStateTransition } from '../../src/lib/stateMachine';
import {
  AiAssistInputSchema,
  CreateComplaintInputSchema,
  TransitionComplaintInputSchema,
  sanitizePlainText,
} from '../../src/schemas/complaint';
import type { Complaint, EscalationRecord, PublicIssue } from '../../src/types/civic';

test('civic category registry has 16 complete bilingual categories', () => {
  assert.equal(CIVIC_CATEGORIES.length, 16);
  for (const cat of CIVIC_CATEGORIES) {
    assert.ok(cat.slug.length > 0);
    assert.ok(cat.nameEn.length > 0);
    assert.ok(cat.nameHi.length > 0);
    assert.ok(cat.subcategories.length >= 2);
  }
  assert.equal(getCategoryBySlug('roads-and-potholes')?.defaultDepartmentId, 'jmc-roads');
});

test('Jabalpur locality and department registries are populated', () => {
  assert.ok(JABALPUR_LOCALITIES.length >= 12);
  assert.ok(JABALPUR_DEPARTMENTS.length >= 10);
});

test('routing suggests verification desk for uncertain Cantonment municipal issues', () => {
  const decision = suggestDepartmentRouting({
    categorySlug: 'roads-and-potholes',
    locality: 'Sadar Cantt',
    ward: 'Cantonment Area',
  });
  assert.equal(decision.suggestedDepartmentId, 'district-verification');
  assert.equal(decision.uncertainJurisdiction, true);
  assert.match(decision.disclaimerEn, /Platform suggestion only/i);
});

test('routing suggests MP PWD for highway and flyover road degradation', () => {
  const decision = suggestDepartmentRouting({
    categorySlug: 'roads-and-potholes',
    locality: 'Madan Mahal',
    road: 'NH-30 Highway Flyover',
  });
  assert.equal(decision.suggestedDepartmentId, 'mp-pwd');
  assert.equal(decision.uncertainJurisdiction, false);
});

test('routing maps water supply, electrical infrastructure, and other issues accurately', () => {
  const water = suggestDepartmentRouting({ categorySlug: 'water-supply', locality: 'Vijay Nagar' });
  const power = suggestDepartmentRouting({ categorySlug: 'public-electrical-infrastructure', locality: 'Napier Town' });
  const other = suggestDepartmentRouting({ categorySlug: 'other-civic-issues', locality: 'Napier Town' });
  assert.equal(water.suggestedDepartmentId, 'jmc-water');
  assert.equal(power.suggestedDepartmentId, 'mpeb-power');
  assert.equal(other.suggestedDepartmentId, 'district-verification');
});

test('urgency assessment escalates immediate hazards and safety keywords', () => {
  const critical = assessUrgencySuggestion({
    categorySlug: 'electricity-and-power',
    immediateHazard: false,
    description: 'Live wire sparking near school gate in Wright Town.',
  });
  assert.equal(critical.suggestedUrgency, 'critical');

  const high = assessUrgencySuggestion({
    categorySlug: 'water-supply',
    immediateHazard: false,
    description: 'Main pipe leakage causing no water near hospital road.',
  });
  assert.equal(high.suggestedUrgency, 'high');
});

test('state machine enforces roles, notes, resolution evidence, and external forwarding guard', () => {
  const citizenCannotAssign = validateStateTransition({
    fromStatus: 'submitted',
    toStatus: 'assigned',
    role: 'citizen',
    note: 'Trying to self assign',
  });
  assert.equal(citizenCannotAssign.valid, false);

  const officerCannotResolveDirectly = validateStateTransition({
    fromStatus: 'work_in_progress',
    toStatus: 'resolved',
    role: 'officer',
    note: 'Marking done without citizen check',
  });
  assert.equal(officerCannotResolveDirectly.valid, false);

  const missingResolutionSummary = validateStateTransition({
    fromStatus: 'work_in_progress',
    toStatus: 'resolution_submitted',
    role: 'officer',
    note: 'Work finished on site',
    resolutionSummary: 'Done',
  });
  assert.equal(missingResolutionSummary.valid, false);

  const validOfficerResolution = validateStateTransition({
    fromStatus: 'work_in_progress',
    toStatus: 'resolution_submitted',
    role: 'officer',
    note: 'Patched pothole with cold-mix asphalt and compacted surface.',
    resolutionSummary: 'Pothole repaired across 4 sqm section with reflective barricade removed.',
  });
  assert.equal(validOfficerResolution.valid, true);

  const disabledForwarding = getAllowedNextStatuses('forwarding_pending', 'district_admin', {
    externalForwardingEnabled: false,
  });
  assert.equal(disabledForwarding.includes('forwarded'), false);

  const citizenConfirms = validateStateTransition({
    fromStatus: 'awaiting_citizen_confirmation',
    toStatus: 'resolved',
    role: 'citizen',
    note: 'Verified repair in person today.',
  });
  assert.equal(citizenConfirms.valid, true);
});

test('redaction generalizes coordinates and strips PII from publicIssue projection', () => {
  const coords = generalizeCoordinates(23.181543, 79.986412);
  assert.ok(coords.lat !== undefined && coords.lng !== undefined);
  assert.notEqual(coords.lat, 23.181543);

  const complaint: Complaint = {
    id: 'cmp_123',
    referenceCode: 'JBP-2026-1001',
    citizenUid: 'user_abc',
    categorySlug: 'streetlights',
    subject: 'Dark stretch near Civic Centre bus stop',
    description: 'Three LED fixtures not working since last week. Contact 9876543210.',
    urgency: 'high',
    immediateHazard: false,
    city: 'Jabalpur',
    locality: 'Civic Centre',
    ward: 'Ward 14',
    road: 'House 42 Private Lane',
    landmark: 'Near Bus Stop',
    locationMethod: 'map',
    lat: 23.168612,
    lng: 79.933819,
    status: 'assigned',
    suggestedDepartmentId: 'jmc-streetlights',
    assignedDepartmentId: 'jmc-streetlights',
    integrationMode: 'internal',
    revision: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isSimulated: false,
  };

  const publicIssue = toPublicIssue(complaint, 4);
  assert.equal('description' in publicIssue, false);
  assert.equal('road' in publicIssue, false);
  assert.equal('landmark' in publicIssue, false);
  assert.equal(publicIssue.confirmationCount, 4);
  assert.notEqual(publicIssue.generalizedLat, complaint.lat);
});

test('duplicate detection finds close matches in same locality and category', () => {
  const existing: PublicIssue[] = [
    {
      id: 'pub_1',
      referenceCode: 'JBP-2026-2001',
      citizenUid: 'u1',
      categorySlug: 'roads-and-potholes',
      subject: 'Deep pothole near Napier Town Square junction',
      locality: 'Napier Town',
      departmentId: 'jmc-roads',
      status: 'under_verification',
      urgency: 'high',
      confirmationCount: 3,
      moderationState: 'approved',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isSimulated: false,
    },
  ];

  const matches = findPotentialDuplicates(
    {
      categorySlug: 'roads-and-potholes',
      subject: 'Large pothole at Napier Town junction',
      description: 'Damaging vehicles near the square crossing.',
      locality: 'Napier Town',
    },
    existing
  );
  assert.equal(matches.length, 1);
  assert.equal(matches[0].referenceCode, 'JBP-2026-2001');
});

test('overdue SLA evaluation identifies breaches idempotently', () => {
  const now = Date.parse('2026-12-03T12:00:00Z');
  const complaints: Complaint[] = [
    {
      id: 'cmp_overdue',
      referenceCode: 'JBP-2026-3001',
      citizenUid: 'u1',
      categorySlug: 'garbage-and-solid-waste',
      subject: 'Uncollected bin overflow at Garha market',
      description: 'Garbage piled up for 4 days.',
      urgency: 'high',
      immediateHazard: false,
      city: 'Jabalpur',
      locality: 'Garha',
      locationMethod: 'manual',
      status: 'submitted',
      suggestedDepartmentId: 'jmc-sanitation',
      assignedDepartmentId: 'jmc-sanitation',
      integrationMode: 'internal',
      revision: 1,
      createdAt: '2026-12-01T00:00:00Z', // 60h elapsed > 12h verification SLA
      updatedAt: '2026-12-01T00:00:00Z',
      isSimulated: false,
    },
  ];

  const firstRun = evaluateOverdueComplaints(complaints, [], now);
  assert.equal(firstRun.length, 1);
  assert.equal(firstRun[0].recommendedLevel, 'department_supervisor');

  const existingEscalations: EscalationRecord[] = [
    {
      id: 'esc_1',
      complaintId: 'cmp_overdue',
      referenceCode: 'JBP-2026-3001',
      reason: 'Already escalated',
      level: 'department_supervisor',
      triggeredByUid: 'admin_1',
      createdAt: '2026-12-02T12:00:00Z',
    },
  ];
  const secondRun = evaluateOverdueComplaints(complaints, existingEscalations, now);
  assert.equal(secondRun.length, 0);
});

test('manual official dossier and Zod schema validation work properly', () => {
  const validInput = CreateComplaintInputSchema.safeParse({
    idempotencyKey: 'idem_valid_0001',
    categorySlug: 'water-supply',
    subject: 'Pipeline burst in Vijay Nagar Sector 2',
    description: 'Clean drinking water leaking continuously onto the main road since morning.',
    locality: 'Vijay Nagar',
  });
  assert.equal(validInput.success, true);

  const missingSubject = CreateComplaintInputSchema.safeParse({
    idempotencyKey: 'idem_invalid_0001',
    categorySlug: 'water-supply',
    subject: 'Hi',
    description: 'Too short subject.',
    locality: 'Vijay Nagar',
  });
  assert.equal(missingSubject.success, false);

  const consentRequired = AiAssistInputSchema.safeParse({
    subject: 'Road broken',
    description: 'Potholes near civic centre junction causing traffic jams.',
    consentGiven: false,
  });
  assert.equal(consentRequired.success, false);

  assert.equal(sanitizePlainText(' <script>alert(1)</script> Hello '), 'scriptalert(1)/script Hello');

  const transitionParsed = TransitionComplaintInputSchema.safeParse({
    complaintId: 'cmp_1',
    toStatus: 'verified',
    note: 'Verified location and photo',
    expectedRevision: 1,
  });
  assert.equal(transitionParsed.success, true);

  const dossier = prepareManualOfficialReport(
    {
      id: 'cmp_d1',
      referenceCode: 'JBP-2026-4001',
      citizenUid: 'u1',
      categorySlug: 'water-supply',
      subject: 'Main valve leakage',
      description: 'Water leaking near Gol Bazar crossing.',
      urgency: 'high',
      immediateHazard: false,
      city: 'Jabalpur',
      locality: 'Gol Bazar',
      locationMethod: 'manual',
      status: 'submitted',
      suggestedDepartmentId: 'jmc-water',
      assignedDepartmentId: 'jmc-water',
      integrationMode: 'internal',
      revision: 1,
      createdAt: '2026-12-03T00:00:00Z',
      updatedAt: '2026-12-03T00:00:00Z',
      isSimulated: false,
    },
    false
  );
  assert.equal(dossier.automatedForwardingEnabled, false);
  const text = formatDossierAsText(dossier);
  assert.match(text, /JBP-2026-4001/);
  assert.match(text, /External government forwarding is currently disabled/);
});
