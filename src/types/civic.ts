export type LanguageCode = 'en' | 'hi';

export type OperationalMode = 'demo' | 'live';

export type StaffRole = 'officer' | 'supervisor' | 'district_admin';

export type ActorRole = 'citizen' | StaffRole | 'system';

export type ComplaintStatus =
  | 'draft'
  | 'submitted'
  | 'under_verification'
  | 'needs_clarification'
  | 'verified'
  | 'assigned'
  | 'forwarding_pending'
  | 'forwarded'
  | 'authority_acknowledged'
  | 'work_in_progress'
  | 'resolution_submitted'
  | 'awaiting_citizen_confirmation'
  | 'resolved'
  | 'reopened'
  | 'rejected'
  | 'duplicate'
  | 'archived';

export type UrgencyLevel = 'low' | 'medium' | 'high' | 'critical';

export type LocationMethod = 'manual' | 'gps' | 'map';

export type IntegrationMode = 'internal' | 'manual_export' | 'authorized_api';

export interface CivicCategory {
  slug: string;
  nameEn: string;
  nameHi: string;
  shortDescEn: string;
  shortDescHi: string;
  iconName: string;
  defaultDepartmentId: string;
  subcategories: { id: string; labelEn: string; labelHi: string }[];
  suggestionsEn: string[];
  suggestionsHi: string[];
  urgencyQuestionEn: string;
  urgencyQuestionHi: string;
  emergencyFlag?: boolean;
}

export interface Department {
  id: string;
  nameEn: string;
  nameHi: string;
  shortCode: string;
  jurisdiction: string;
  slaVerificationHours: number;
  slaResolutionHours: number;
  officialChannelName?: string;
  officialChannelUrl?: string;
  active: boolean;
}

export interface RoutingRule {
  id: string;
  categorySlug: string;
  wardPattern?: string;
  departmentId: string;
  priority: number;
  active: boolean;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  preferredLanguage: LanguageCode;
  city: string;
  ward?: string;
  inAppNotifications: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StaffMember {
  uid: string;
  displayName: string;
  email: string;
  role: StaffRole;
  departmentId: string;
  jurisdictions: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintLocation {
  city: string;
  locality: string;
  ward?: string;
  road?: string;
  landmark?: string;
  locationInstructions?: string;
  locationMethod: LocationMethod;
  lat?: number;
  lng?: number;
}

export interface ComplaintAttachmentPreview {
  dataUrl: string;
  mimeType: string;
  sizeBytes: number;
  redactedConfirmed: boolean;
}

export interface Complaint {
  id: string;
  referenceCode: string;
  citizenUid: string;
  categorySlug: string;
  subcategory?: string;
  subject: string;
  description: string;
  status: ComplaintStatus;
  urgency: UrgencyLevel;
  immediateHazard: boolean;
  city: string;
  locality: string;
  ward?: string;
  road?: string;
  landmark?: string;
  locationInstructions?: string;
  locationMethod: LocationMethod;
  lat?: number;
  lng?: number;
  suggestedDepartmentId: string;
  assignedDepartmentId: string;
  assignedOfficerUid?: string;
  routingExplanation?: string;
  integrationMode: IntegrationMode;
  externalReferenceId?: string;
  resolutionSummary?: string;
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
  hasAttachment?: boolean;
  expectedCompletionAt?: string;
  escalatedLevel?: 'none' | 'department_supervisor' | 'district_admin' | 'adm_review';
  revision: number;
  createdAt: string;
  updatedAt: string;
  isSimulated?: boolean;
}

export interface ComplaintEvent {
  id: string;
  complaintId: string;
  actorUid: string;
  actorRole: ActorRole;
  fromStatus: ComplaintStatus | 'none';
  toStatus: ComplaintStatus;
  note: string;
  createdAt: string;
}

export interface PublicIssue {
  id: string;
  referenceCode: string;
  citizenUid: string;
  categorySlug: string;
  subject: string;
  locality: string;
  ward?: string;
  generalizedLat?: number;
  generalizedLng?: number;
  status: ComplaintStatus;
  urgency: UrgencyLevel;
  departmentId: string;
  confirmationCount: number;
  moderationState: 'approved' | 'pending' | 'hidden';
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
  createdAt: string;
  updatedAt: string;
  isSimulated?: boolean;
}

export interface NotificationItem {
  id: string;
  recipientUid: string;
  complaintId: string;
  referenceCode?: string;
  type:
    | 'registered'
    | 'clarification'
    | 'assigned'
    | 'status_change'
    | 'acknowledged'
    | 'resolution'
    | 'reopened'
    | 'escalation';
  title: string;
  body: string;
  read: boolean;
  deepLink: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorRole: ActorRole;
  action: string;
  targetType: 'complaint' | 'staff' | 'routing_rule' | 'moderation' | 'escalation' | 'integration';
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface EscalationRecord {
  id: string;
  complaintId: string;
  referenceCode: string;
  level: 'department_supervisor' | 'district_admin' | 'adm_review';
  reason: string;
  triggeredByUid: string;
  createdAt: string;
}

export type DraftStatus = 'saved_locally' | 'ready_to_submit' | 'submitting' | 'submitted' | 'failed';

export interface OfflineDraft {
  id: string;
  categorySlug: string;
  subcategory: string;
  subject: string;
  description: string;
  urgency: UrgencyLevel;
  immediateHazard: boolean;
  city: string;
  locality: string;
  ward: string;
  road: string;
  landmark: string;
  locationInstructions: string;
  locationMethod: LocationMethod;
  lat?: number;
  lng?: number;
  attachment?: ComplaintAttachmentPreview;
  draftStatus: DraftStatus;
  errorMessage?: string;
  updatedAt: string;
}

export interface GovIntegrationDossier {
  nagarFixReference: string;
  generatedAt: string;
  category: string;
  subject: string;
  description: string;
  locationSummary: string;
  suggestedDepartment: string;
  officialChannelName: string;
  officialChannelUrl: string;
  automatedForwardingEnabled: boolean;
  disclosure: string;
}
