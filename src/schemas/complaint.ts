import { z } from 'zod';

export const ComplaintStatusSchema = z.enum([
  'draft',
  'submitted',
  'under_verification',
  'needs_clarification',
  'verified',
  'assigned',
  'forwarding_pending',
  'forwarded',
  'authority_acknowledged',
  'work_in_progress',
  'resolution_submitted',
  'awaiting_citizen_confirmation',
  'resolved',
  'reopened',
  'rejected',
  'duplicate',
  'archived',
]);

export const UrgencySchema = z.enum(['low', 'medium', 'high', 'critical']);
export const LocationMethodSchema = z.enum(['manual', 'gps', 'map']);
export const IntegrationModeSchema = z.enum(['internal', 'manual_export', 'authorized_api']);

export const SafeIdSchema = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid identifier format');

export const CreateComplaintInputSchema = z.object({
  idempotencyKey: SafeIdSchema.min(8),
  categorySlug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/),
  subcategory: z.string().max(80).optional(),
  subject: z.string().trim().min(5, 'Subject must be at least 5 characters').max(160),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  urgency: UrgencySchema.default('medium'),
  immediateHazard: z.boolean().default(false),
  city: z.string().trim().min(2).max(80).default('Jabalpur'),
  locality: z.string().trim().min(2, 'Locality or area is required').max(120),
  ward: z.string().trim().max(80).optional(),
  road: z.string().trim().max(160).optional(),
  landmark: z.string().trim().max(160).optional(),
  locationInstructions: z.string().trim().max(400).optional(),
  locationMethod: LocationMethodSchema.default('manual'),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  hasAttachment: z.boolean().optional(),
});

export const TransitionComplaintInputSchema = z.object({
  complaintId: SafeIdSchema,
  toStatus: ComplaintStatusSchema,
  note: z.string().trim().min(3, 'Please provide a brief reason or update note').max(600),
  expectedRevision: z.number().int().min(1),
  assignedDepartmentId: SafeIdSchema.optional(),
  assignedOfficerUid: SafeIdSchema.optional(),
  resolutionSummary: z.string().trim().max(1000).optional(),
});

export const AiAssistInputSchema = z.object({
  subject: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(2000),
  locality: z.string().trim().max(120).optional(),
  consentGiven: z.literal(true),
  language: z.enum(['en', 'hi']).default('en'),
});

export const RoutingRuleInputSchema = z.object({
  id: SafeIdSchema.optional(),
  categorySlug: z.string().min(2).max(64),
  wardPattern: z.string().max(80).optional(),
  departmentId: SafeIdSchema,
  priority: z.number().int().min(1).max(100),
  active: z.boolean(),
});

export const StaffMemberInputSchema = z.object({
  uid: SafeIdSchema,
  displayName: z.string().trim().min(2).max(100),
  email: z.string().email().max(160),
  role: z.enum(['officer', 'supervisor', 'district_admin']),
  departmentId: SafeIdSchema,
  jurisdictions: z.array(z.string().min(1).max(80)).max(25),
  active: z.boolean(),
});

export function sanitizePlainText(input: string): string {
  return input.replace(/[<>]/g, '').trim();
}
