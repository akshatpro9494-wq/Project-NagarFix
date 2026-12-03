import type { Complaint, PublicIssue } from '../types/civic';

/**
 * Generalizes exact GPS coordinates to ~300m neighborhood precision (3 decimal places ~ 110m, rounded to 0.003 grid)
 * so public explorer maps never expose private residential coordinates.
 */
export function generalizeCoordinates(lat?: number, lng?: number): { lat?: number; lng?: number } {
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return {};
  }
  const step = 0.003;
  return {
    lat: Number((Math.round(lat / step) * step).toFixed(4)),
    lng: Number((Math.round(lng / step) * step).toFixed(4)),
  };
}

/**
 * Produces a privacy-safe public issue projection stripping citizen names, emails,
 * phone numbers, exact street/house details, and private coordinates.
 */
export function toPublicIssue(complaint: Complaint, existingConfirmations = 0): PublicIssue {
  const generalized = generalizeCoordinates(complaint.lat, complaint.lng);
  return {
    id: complaint.id,
    referenceCode: complaint.referenceCode,
    citizenUid: complaint.citizenUid,
    categorySlug: complaint.categorySlug,
    subject: complaint.subject,
    locality: complaint.locality,
    ward: complaint.ward,
    generalizedLat: generalized.lat,
    generalizedLng: generalized.lng,
    status: complaint.status,
    urgency: complaint.urgency,
    departmentId: complaint.assignedDepartmentId,
    confirmationCount: existingConfirmations,
    moderationState: 'approved',
    beforePhotoUrl: complaint.beforePhotoUrl,
    afterPhotoUrl: complaint.afterPhotoUrl,
    createdAt: complaint.createdAt,
    updatedAt: complaint.updatedAt,
    isSimulated: complaint.isSimulated,
  };
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\u0900-\u097f\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3)
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface DuplicateCandidate {
  issueId: string;
  referenceCode: string;
  subject: string;
  locality: string;
  status: string;
  score: number;
  reason: string;
}

export function findPotentialDuplicates(
  draft: {
    categorySlug: string;
    subject: string;
    description: string;
    locality: string;
  },
  existingIssues: PublicIssue[]
): DuplicateCandidate[] {
  const draftTokens = tokenize(`${draft.subject} ${draft.description}`);
  const draftLocality = draft.locality.trim().toLowerCase();

  const candidates: DuplicateCandidate[] = [];

  for (const issue of existingIssues) {
    if (issue.moderationState !== 'approved') continue;
    if (['resolved', 'archived', 'rejected', 'duplicate'].includes(issue.status)) continue;

    const sameCategory = issue.categorySlug === draft.categorySlug;
    const sameLocality =
      issue.locality.toLowerCase().includes(draftLocality) ||
      draftLocality.includes(issue.locality.toLowerCase());

    if (!sameCategory && !sameLocality) continue;

    const issueTokens = tokenize(issue.subject);
    const textScore = jaccardSimilarity(draftTokens, issueTokens);
    const combinedScore =
      (sameCategory ? 0.35 : 0) + (sameLocality ? 0.3 : 0) + textScore * 0.35;

    if (combinedScore >= 0.55) {
      candidates.push({
        issueId: issue.id,
        referenceCode: issue.referenceCode,
        subject: issue.subject,
        locality: issue.locality,
        status: issue.status,
        score: Number(combinedScore.toFixed(2)),
        reason: sameCategory && sameLocality
          ? 'Same civic category & locality'
          : 'Similar subject in nearby area',
      });
    }
  }

  return candidates.sort((a, b) => b.score - a.score).slice(0, 3);
}

/**
 * Strips EXIF metadata and compresses image client-side via HTML5 Canvas re-encoding.
 */
export async function compressAndStripExif(
  file: File,
  maxDimension = 1280,
  quality = 0.78
): Promise<{ dataUrl: string; mimeType: string; sizeBytes: number }> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Only JPEG, PNG, and WebP images are supported.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image exceeds 10 MB maximum before compression.');
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas image processing unavailable.');

  // Drawing to a fresh canvas strips all EXIF / GPS / camera metadata
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const base64Length = dataUrl.split(',')[1]?.length ?? 0;
  const approxBytes = Math.round((base64Length * 3) / 4);

  return {
    dataUrl,
    mimeType: 'image/jpeg',
    sizeBytes: approxBytes,
  };
}
