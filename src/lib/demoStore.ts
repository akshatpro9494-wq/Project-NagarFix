import type {
  AuditLogEntry,
  Complaint,
  ComplaintEvent,
  EscalationRecord,
  NotificationItem,
  PublicIssue,
  RoutingRule,
  StaffMember,
} from '../types/civic';
import { DEFAULT_ROUTING_RULES } from './jabalpur';
import { toPublicIssue } from './redaction';

const DEMO_STORAGE_KEY = 'nagarfix_isolated_demo_sandbox_v1';

export interface DemoSandboxState {
  sessionId: string;
  complaints: Complaint[];
  events: Record<string, ComplaintEvent[]>;
  publicIssues: PublicIssue[];
  confirmedIssueIds: string[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  escalations: EscalationRecord[];
  routingRules: RoutingRule[];
  staff: StaffMember[];
}

function createSeedSandboxState(): DemoSandboxState {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();

  const complaints: Complaint[] = [
    {
      id: 'demo-cmp-101',
      referenceCode: 'NF-JBP-260101',
      citizenUid: 'demo-citizen-local',
      categorySlug: 'roads-and-potholes',
      subcategory: 'deep-pothole',
      subject: 'Deep waterlogged pothole near Wright Town Stadium gate',
      description:
        'A 1.5-foot wide crater has formed along the left kerb near the stadium approach, causing two-wheelers to swerve during morning peak traffic.',
      status: 'awaiting_citizen_confirmation',
      urgency: 'high',
      immediateHazard: false,
      city: 'Jabalpur',
      locality: 'Wright Town',
      ward: 'Ward 21',
      road: 'Stadium Approach Road',
      landmark: 'Opposite Pt. Ravi Shankar Shukla Stadium Gate 2',
      locationMethod: 'map',
      lat: 23.1592,
      lng: 79.9275,
      suggestedDepartmentId: 'jmc-roads',
      assignedDepartmentId: 'jmc-roads',
      assignedOfficerUid: 'demo-officer-roads',
      routingExplanation: 'Suggested based on category "Roads & Potholes" and Wright Town (Ward 21).',
      integrationMode: 'internal',
      resolutionSummary:
        'Hot-mix asphalt patch laid, compacted with road roller, and kerbside storm drain inlet cleared.',
      beforePhotoUrl: '/src/assets/images/evidence_road_before_1796287739634.jpg',
      afterPhotoUrl: '/src/assets/images/evidence_road_after_1796287739832.jpg',
      hasAttachment: true,
      revision: 4,
      createdAt: hoursAgo(92),
      updatedAt: hoursAgo(6),
      isSimulated: true,
    },
    {
      id: 'demo-cmp-102',
      referenceCode: 'NF-JBP-260102',
      citizenUid: 'demo-citizen-local',
      categorySlug: 'streetlights',
      subcategory: 'entire-stretch-dark',
      subject: 'Six consecutive LED streetlights non-functional in Vijay Nagar Sector 2',
      description:
        'Poles along the main park lane have remained unlit for four nights, creating poor visibility for evening walkers and school buses.',
      status: 'resolved',
      urgency: 'medium',
      immediateHazard: false,
      city: 'Jabalpur',
      locality: 'Vijay Nagar',
      ward: 'Ward 42',
      road: 'Sector 2 Park Avenue',
      landmark: 'Near Central Park North Gate',
      locationMethod: 'manual',
      lat: 23.1889,
      lng: 79.9083,
      suggestedDepartmentId: 'jmc-streetlights',
      assignedDepartmentId: 'jmc-streetlights',
      assignedOfficerUid: 'demo-officer-lights',
      routingExplanation: 'Suggested based on category "Streetlights" and Vijay Nagar (Ward 42).',
      integrationMode: 'internal',
      resolutionSummary: 'Replaced faulty timer relay box and 2 damaged LED drivers; all 6 poles tested at dusk.',
      afterPhotoUrl: '/src/assets/images/evidence_streetlight_fixed_1796287740220.jpg',
      hasAttachment: false,
      revision: 5,
      createdAt: hoursAgo(140),
      updatedAt: hoursAgo(18),
      isSimulated: true,
    },
    {
      id: 'demo-cmp-103',
      referenceCode: 'NF-JBP-260103',
      citizenUid: 'demo-citizen-other',
      categorySlug: 'water-supply',
      subcategory: 'pipeline-leak',
      subject: 'Continuous clean water leakage at Napier Town valve chamber',
      description:
        'Clean potable water is seeping from the corner valve pit every morning during the 6 AM supply window, reducing pressure for 18 households.',
      status: 'work_in_progress',
      urgency: 'high',
      immediateHazard: false,
      city: 'Jabalpur',
      locality: 'Napier Town',
      ward: 'Ward 18',
      road: 'Russell Chowk Link Lane',
      landmark: 'Near Model High School Corner',
      locationMethod: 'gps',
      lat: 23.1628,
      lng: 79.9397,
      suggestedDepartmentId: 'jmc-water',
      assignedDepartmentId: 'jmc-water',
      assignedOfficerUid: 'demo-officer-water',
      routingExplanation: 'Suggested based on category "Water Supply" and Napier Town (Ward 18).',
      integrationMode: 'internal',
      expectedCompletionAt: new Date(now + 24 * 3600_000).toISOString(),
      revision: 3,
      createdAt: hoursAgo(58),
      updatedAt: hoursAgo(8),
      isSimulated: true,
    },
    {
      id: 'demo-cmp-104',
      referenceCode: 'NF-JBP-260104',
      citizenUid: 'demo-citizen-local',
      categorySlug: 'drainage-and-sewage',
      subcategory: 'open-manhole',
      subject: 'Broken concrete manhole slab near Madan Mahal railway underpass',
      description:
        'Heavy vehicles cracked the storm drain cover on the left shoulder. Needs immediate barricading and slab replacement.',
      status: 'submitted',
      urgency: 'critical',
      immediateHazard: true,
      city: 'Jabalpur',
      locality: 'Madan Mahal',
      ward: 'Ward 24',
      road: 'Station Road',
      landmark: 'Madan Mahal Underpass East Ramp',
      locationMethod: 'manual',
      lat: 23.1536,
      lng: 79.9141,
      suggestedDepartmentId: 'jmc-drainage',
      assignedDepartmentId: 'jmc-drainage',
      routingExplanation: 'Suggested based on category "Drainage & Sewage" and Madan Mahal (Ward 24).',
      integrationMode: 'internal',
      revision: 1,
      createdAt: hoursAgo(30),
      updatedAt: hoursAgo(30),
      isSimulated: true,
    },
  ];

  const events: Record<string, ComplaintEvent[]> = {
    'demo-cmp-101': [
      { id: 'ev-101-1', complaintId: 'demo-cmp-101', actorUid: 'demo-citizen-local', actorRole: 'citizen', fromStatus: 'none', toStatus: 'submitted', note: 'Complaint registered in NagarFix demonstration sandbox.', createdAt: hoursAgo(92) },
      { id: 'ev-101-2', complaintId: 'demo-cmp-101', actorUid: 'demo-officer-roads', actorRole: 'officer', fromStatus: 'submitted', toStatus: 'verified', note: 'Location & carriageway damage verified on Ward 21 inspection list.', createdAt: hoursAgo(74) },
      { id: 'ev-101-3', complaintId: 'demo-cmp-101', actorUid: 'demo-officer-roads', actorRole: 'officer', fromStatus: 'verified', toStatus: 'work_in_progress', note: 'Patching crew dispatched with hot-mix tarmac unit.', createdAt: hoursAgo(28) },
      { id: 'ev-101-4', complaintId: 'demo-cmp-101', actorUid: 'demo-officer-roads', actorRole: 'officer', fromStatus: 'work_in_progress', toStatus: 'awaiting_citizen_confirmation', note: 'Repair completed with before/after photographic evidence.', createdAt: hoursAgo(6) },
    ],
    'demo-cmp-102': [
      { id: 'ev-102-1', complaintId: 'demo-cmp-102', actorUid: 'demo-citizen-local', actorRole: 'citizen', fromStatus: 'none', toStatus: 'submitted', note: 'Streetlight outage reported.', createdAt: hoursAgo(140) },
      { id: 'ev-102-2', complaintId: 'demo-cmp-102', actorUid: 'demo-officer-lights', actorRole: 'officer', fromStatus: 'submitted', toStatus: 'resolution_submitted', note: 'Timer relay & LED drivers replaced.', createdAt: hoursAgo(24) },
      { id: 'ev-102-3', complaintId: 'demo-cmp-102', actorUid: 'demo-citizen-local', actorRole: 'citizen', fromStatus: 'resolution_submitted', toStatus: 'resolved', note: 'Citizen confirmed all 6 streetlights working.', createdAt: hoursAgo(18) },
    ],
    'demo-cmp-103': [
      { id: 'ev-103-1', complaintId: 'demo-cmp-103', actorUid: 'demo-citizen-other', actorRole: 'citizen', fromStatus: 'none', toStatus: 'submitted', note: 'Valve leakage reported.', createdAt: hoursAgo(58) },
      { id: 'ev-103-2', complaintId: 'demo-cmp-103', actorUid: 'demo-officer-water', actorRole: 'officer', fromStatus: 'submitted', toStatus: 'work_in_progress', note: 'Gasket replacement crew scheduled for morning shutdown window.', createdAt: hoursAgo(8) },
    ],
    'demo-cmp-104': [
      { id: 'ev-104-1', complaintId: 'demo-cmp-104', actorUid: 'demo-citizen-local', actorRole: 'citizen', fromStatus: 'none', toStatus: 'submitted', note: 'Open manhole safety hazard reported.', createdAt: hoursAgo(30) },
    ],
  };

  const confirmationSeeds = [14, 9, 11, 19];
  const publicIssues = complaints.map((c, idx) => toPublicIssue(c, confirmationSeeds[idx] ?? 2));

  const notifications: NotificationItem[] = [
    {
      id: 'notif-101',
      recipientUid: 'demo-citizen-local',
      complaintId: 'demo-cmp-101',
      referenceCode: 'NF-JBP-260101',
      type: 'resolution',
      title: 'Resolution evidence uploaded — confirm repair',
      body: 'Simulated officer submitted completion photos for Wright Town pothole (NF-JBP-260101). Please confirm or reopen.',
      read: false,
      deepLink: '/complaints/demo-cmp-101',
      createdAt: hoursAgo(6),
    },
    {
      id: 'notif-102',
      recipientUid: 'demo-citizen-local',
      complaintId: 'demo-cmp-104',
      referenceCode: 'NF-JBP-260104',
      type: 'registered',
      title: 'Complaint registered in Demo Sandbox',
      body: 'Reference NF-JBP-260104 queued for Drainage & Sewage verification.',
      read: true,
      deepLink: '/complaints/demo-cmp-104',
      createdAt: hoursAgo(30),
    },
  ];

  const auditLogs: AuditLogEntry[] = [
    {
      id: 'aud-101',
      actorUid: 'demo-officer-roads',
      actorRole: 'officer',
      action: 'SUBMIT_RESOLUTION',
      targetType: 'complaint',
      targetId: 'demo-cmp-101',
      summary: 'Uploaded completion evidence for NF-JBP-260101 (Wright Town).',
      createdAt: hoursAgo(6),
    },
    {
      id: 'aud-102',
      actorUid: 'demo-admin-jbp',
      actorRole: 'district_admin',
      action: 'SEED_SANDBOX',
      targetType: 'routing_rule',
      targetId: 'rule-roads',
      summary: 'Initialized isolated Jabalpur demonstration dataset (fictional records).',
      createdAt: hoursAgo(92),
    },
  ];

  const staff: StaffMember[] = [
    {
      uid: 'demo-officer-roads',
      displayName: 'R. Verma (Demo Engineer)',
      email: 'roads-demo@example.invalid',
      role: 'officer',
      departmentId: 'jmc-roads',
      jurisdictions: ['Ward 14', 'Ward 18', 'Ward 21', 'Ward 24'],
      active: true,
      createdAt: hoursAgo(200),
      updatedAt: hoursAgo(200),
    },
    {
      uid: 'demo-officer-water',
      displayName: 'S. Tiwari (Demo Water Desk)',
      email: 'water-demo@example.invalid',
      role: 'officer',
      departmentId: 'jmc-water',
      jurisdictions: ['Ward 18', 'Ward 31', 'Ward 42'],
      active: true,
      createdAt: hoursAgo(200),
      updatedAt: hoursAgo(200),
    },
    {
      uid: 'demo-officer-drainage',
      displayName: 'A. Patel (Demo Drainage Desk)',
      email: 'drainage-demo@example.invalid',
      role: 'officer',
      departmentId: 'jmc-drainage',
      jurisdictions: ['Ward 24', 'Ward 28', 'Ward 36'],
      active: true,
      createdAt: hoursAgo(200),
      updatedAt: hoursAgo(200),
    },
    {
      uid: 'demo-admin-jbp',
      displayName: 'District Oversight (Demo Admin)',
      email: 'oversight-demo@example.invalid',
      role: 'district_admin',
      departmentId: 'district-verification',
      jurisdictions: ['All Jabalpur Wards'],
      active: true,
      createdAt: hoursAgo(200),
      updatedAt: hoursAgo(200),
    },
  ];

  return {
    sessionId: `demo-${Math.random().toString(36).slice(2, 8)}`,
    complaints,
    events,
    publicIssues,
    confirmedIssueIds: [],
    notifications,
    auditLogs,
    escalations: [],
    routingRules: DEFAULT_ROUTING_RULES,
    staff,
  };
}

export function loadDemoSandbox(): DemoSandboxState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedSandboxState();
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as DemoSandboxState;
  } catch {
    return createSeedSandboxState();
  }
}

export function saveDemoSandbox(state: DemoSandboxState): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetDemoSandbox(): DemoSandboxState {
  const seed = createSeedSandboxState();
  saveDemoSandbox(seed);
  return seed;
}
