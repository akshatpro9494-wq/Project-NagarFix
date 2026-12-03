import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ClipboardCopy,
  Download,
  ExternalLink,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { useParams } from 'react-router-dom';
import { ImagePreviewModal } from '../components/ImagePreviewModal';
import { StatusLabel } from '../components/StatusLabel';
import { TransitionLink } from '../components/TransitionLink';
import { useCivic } from '../context/CivicContext';
import { getCategoryBySlug } from '../lib/categories';
import { formatDossierAsText, prepareManualOfficialReport } from '../lib/govIntegration';
import { getDepartmentById } from '../lib/jabalpur';
import { getActiveSharedTransitionKey } from '../lib/motion';
import { STATUS_METADATA } from '../lib/stateMachine';
import type { Complaint, ComplaintEvent } from '../types/civic';

export const ComplaintDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    language,
    mode,
    activeActorUid,
    publicIssues,
    loadComplaintDetails,
    transitionComplaint,
  } = useCivic();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [events, setEvents] = useState<ComplaintEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [noteInput, setNoteInput] = useState('');
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedDossier, setCopiedDossier] = useState(false);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [previewImg, setPreviewImg] = useState<{ src: string; alt: string; caption: string } | null>(null);
  const activeSharedKey = getActiveSharedTransitionKey();

  const load = async (preserveVisible = false) => {
    if (!id) return;
    if (!preserveVisible) setLoading(true);
    try {
      const res = await loadComplaintDetails(id);
      if (res.complaint) {
        setComplaint(res.complaint);
        setEvents(res.events);
      } else {
        // Fallback to redacted public issue view if viewer is not the owner/assigned staff
        const pub = publicIssues.find((p) => p.id === id);
        if (pub) {
          setComplaint({
            id: pub.id,
            referenceCode: pub.referenceCode,
            citizenUid: pub.citizenUid,
            categorySlug: pub.categorySlug,
            subject: pub.subject,
            description: 'Public redacted summary view. Full private description and timeline are restricted to the reporting citizen and authorized department officers.',
            status: pub.status,
            urgency: pub.urgency,
            immediateHazard: false,
            city: 'Jabalpur',
            locality: pub.locality,
            ward: pub.ward,
            locationMethod: 'manual',
            suggestedDepartmentId: pub.departmentId,
            assignedDepartmentId: pub.departmentId,
            integrationMode: 'internal',
            beforePhotoUrl: pub.beforePhotoUrl,
            afterPhotoUrl: pub.afterPhotoUrl,
            revision: 1,
            createdAt: pub.createdAt,
            updatedAt: pub.updatedAt,
            isSimulated: pub.isSimulated,
          });
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, mode]);

  if (loading && !complaint) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-5" aria-busy="true">
        <div className="h-5 w-44 bg-slate-200 rounded animate-pulse" />
        <div className="h-48 w-full bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-64 w-full bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#14283F]">Complaint Record Unavailable</h1>
        <p className="text-sm text-slate-600">
          This record may not exist or requires sign-in by the reporting citizen or assigned officer.
        </p>
        <TransitionLink to="/explore" className="text-sm font-semibold text-[#087F8C] underline">
          Browse Public Issue Explorer
        </TransitionLink>
      </div>
    );
  }

  const category = getCategoryBySlug(complaint.categorySlug);
  const dept = getDepartmentById(complaint.assignedDepartmentId);
  const isOwner = complaint.citizenUid === activeActorUid;
  const dossier = prepareManualOfficialReport(complaint, false);
  const sharedName = activeSharedKey === `cmp-${complaint.id}` ? `cmp-${complaint.id}` : undefined;
  const visibleEvents = showAllEvents || events.length <= 5 ? events : events.slice(-5);

  const handleCitizenAction = async (toStatus: 'under_verification' | 'resolved' | 'reopened', defaultNote: string) => {
    setActionError(null);
    setActionMsg(null);
    try {
      await transitionComplaint({
        complaintId: complaint.id,
        toStatus,
        note: noteInput.trim() || defaultNote,
      });
      setNoteInput('');
      setActionMsg(`Status updated to ${STATUS_METADATA[toStatus].labelEn}.`);
      await load(true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update complaint.');
    }
  };

  const handleCopyDossier = async () => {
    const text = formatDossierAsText(dossier);
    await navigator.clipboard.writeText(text);
    setCopiedDossier(true);
    setTimeout(() => setCopiedDossier(false), 2500);
  };

  const handleDownloadDossier = () => {
    const blob = new Blob([formatDossierAsText(dossier)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${complaint.referenceCode}-official-dossier.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <TransitionLink to="/dashboard" className="hover:text-[#087F8C]">Dashboard</TransitionLink>
          <span>/</span>
          <span className="font-mono text-[#14283F] font-semibold">{complaint.referenceCode}</span>
        </div>
        {complaint.isSimulated && (
          <span className="font-semibold text-amber-800">Simulated Demonstration Record</span>
        )}
      </div>

      {/* Header Summary Card */}
      <section
        style={sharedName ? { viewTransitionName: sharedName } : undefined}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm font-bold text-[#087F8C]">{complaint.referenceCode}</span>
              <StatusLabel status={complaint.status} language={language} />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#14283F]">{complaint.subject}</h1>
            <p className="text-xs text-slate-600">
              {language === 'hi' ? category?.nameHi : category?.nameEn} · {complaint.locality}
              {complaint.ward ? ` (${complaint.ward})` : ''} · {complaint.city}
            </p>
          </div>

          <div className="text-right text-xs text-slate-500 tabular-nums">
            <p>Submitted: {new Date(complaint.createdAt).toLocaleString()}</p>
            <p className="mt-0.5">Urgency: <span className="font-semibold text-[#14283F] capitalize">{complaint.urgency}</span></p>
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line border-t border-slate-100 pt-4">
          {complaint.description}
        </p>

        {/* Departmental Routing & Integration Disclosure */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <p className="font-semibold text-[#14283F]">Assigned / Suggested Department</p>
            <p className="text-sm font-semibold text-[#087F8C] mt-0.5">
              {language === 'hi' ? dept.nameHi : dept.nameEn}
            </p>
            {complaint.routingExplanation && (
              <p className="text-slate-600 mt-1">{complaint.routingExplanation}</p>
            )}
          </div>
          <div>
            <p className="font-semibold text-[#14283F]">Official Government Integration Status</p>
            <p className="text-slate-600 mt-0.5">
              Managed internally on NagarFix. Automated external government dispatch is disabled until authorized credentials are configured.
            </p>
          </div>
        </div>
      </section>

      {/* Before & After Resolution Evidence Comparison */}
      {(complaint.beforePhotoUrl || complaint.afterPhotoUrl || complaint.resolutionSummary) && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#14283F]">Resolution Evidence & Visual Record</h2>
          {complaint.resolutionSummary && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 text-sm text-emerald-950">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-800 mb-1">
                Officer-Reported Work Summary
              </p>
              <p>{complaint.resolutionSummary}</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {complaint.beforePhotoUrl && (
              <figure className="space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewImg({
                      src: complaint.beforePhotoUrl!,
                      alt: 'Before repair civic evidence',
                      caption: `${complaint.referenceCode} · Before — Reported Condition`,
                    })
                  }
                  className="nf-tactile w-full block rounded-lg overflow-hidden border border-slate-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#087F8C]"
                >
                  <img
                    src={complaint.beforePhotoUrl}
                    alt="Before repair civic evidence"
                    className="w-full h-56 object-cover"
                    referrerPolicy="no-referrer"
                  />
                </button>
                <figcaption className="text-xs font-medium text-slate-600">Before — Reported Condition (Click to enlarge)</figcaption>
              </figure>
            )}
            {complaint.afterPhotoUrl && (
              <figure className="space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewImg({
                      src: complaint.afterPhotoUrl!,
                      alt: 'After repair civic evidence',
                      caption: `${complaint.referenceCode} · After — Completion Evidence`,
                    })
                  }
                  className="nf-tactile w-full block rounded-lg overflow-hidden border border-slate-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#087F8C]"
                >
                  <img
                    src={complaint.afterPhotoUrl}
                    alt="After repair civic evidence"
                    className="w-full h-56 object-cover"
                    referrerPolicy="no-referrer"
                  />
                </button>
                <figcaption className="text-xs font-semibold text-emerald-700">After — Completion Evidence (Click to enlarge)</figcaption>
              </figure>
            )}
          </div>
        </section>
      )}

      {/* Citizen Verification / Clarification / Reopen Actions */}
      {isOwner &&
        ['needs_clarification', 'resolution_submitted', 'awaiting_citizen_confirmation', 'resolved'].includes(
          complaint.status
        ) && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#14283F]">Citizen Action Required</h2>
            <p className="text-xs text-slate-600">
              {complaint.status === 'needs_clarification'
                ? 'An officer requested additional location or issue details.'
                : complaint.status === 'resolved'
                  ? 'You confirmed this repair. If the problem reoccurs, you can reopen it with context.'
                  : 'An officer submitted completion evidence. Please inspect the repair and confirm closure or reopen if unresolved.'}
            </p>

            <textarea
              rows={2}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Add confirmation note, clarification details, or reason for reopening..."
              className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087F8C]"
            />

            {actionError && <p role="alert" className="nf-status-enter text-xs text-red-700 font-medium">{actionError}</p>}
            {actionMsg && <p role="status" className="nf-status-enter text-xs text-emerald-700 font-medium">{actionMsg}</p>}

            <div className="flex flex-wrap gap-3">
              {complaint.status === 'needs_clarification' && (
                <button
                  type="button"
                  onClick={() => handleCitizenAction('under_verification', 'Citizen provided clarification details.')}
                  className="nf-tactile px-4 py-2 rounded-lg bg-[#087F8C] text-white text-xs font-semibold cursor-pointer"
                >
                  Submit Clarification
                </button>
              )}

              {['resolution_submitted', 'awaiting_citizen_confirmation'].includes(complaint.status) && (
                <button
                  type="button"
                  onClick={() => handleCitizenAction('resolved', 'Citizen verified and confirmed completed repair.')}
                  className="nf-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Confirm Repair Resolved</span>
                </button>
              )}

              {['resolution_submitted', 'awaiting_citizen_confirmation', 'resolved'].includes(complaint.status) && (
                <button
                  type="button"
                  onClick={() => handleCitizenAction('reopened', 'Issue remains unresolved; citizen requested reopening.')}
                  className="nf-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Reopen Complaint</span>
                </button>
              )}
            </div>
          </section>
        )}

      {/* Chronological Timeline & Manual Official Dossier Export */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#14283F]">Chronological Audit Timeline</h2>
            {events.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAllEvents((v) => !v)}
                className="nf-tactile-subtle inline-flex items-center gap-1 text-xs font-semibold text-[#087F8C] hover:underline cursor-pointer"
              >
                <span>{showAllEvents ? 'Show recent 5' : `Show all ${events.length} events`}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${showAllEvents ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          {events.length === 0 ? (
            <p className="text-xs text-slate-500">
              Detailed timeline events are visible to the reporting citizen and authorized department officers.
            </p>
          ) : (
            <ol className="space-y-4 border-l border-slate-200 pl-4 ml-1">
              {visibleEvents.map((ev) => (
                <li key={ev.id} className="nf-enter space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#14283F]">
                      {STATUS_METADATA[ev.toStatus]?.labelEn ?? ev.toStatus}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {new Date(ev.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">{ev.note}</p>
                  <p className="text-[11px] text-slate-400">Actor role: {ev.actorRole}</p>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-start gap-2">
            <ShieldAlert className="w-5 h-5 text-[#F4A340] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[#14283F]">Manual Official Submission Dossier</h2>
              <p className="text-xs text-slate-600 mt-1">{dossier.disclosure}</p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-1">
            <p><span className="font-semibold">Channel:</span> {dossier.officialChannelName}</p>
            <p><span className="font-semibold">Reference:</span> <span className="font-mono">{dossier.nagarFixReference}</span></p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyDossier}
              className="nf-tactile inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#14283F] hover:bg-slate-50 cursor-pointer"
            >
              <ClipboardCopy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copiedDossier ? 'Copied Dossier' : 'Copy Report Text'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadDossier}
              className="nf-tactile inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#14283F] hover:bg-slate-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export TXT</span>
            </button>
            <a
              href={dossier.officialChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="nf-tactile inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#14283F] text-white text-xs font-semibold hover:bg-[#1e3a5a]"
            >
              <span>Official Portal</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>
      </div>

      <ImagePreviewModal
        open={Boolean(previewImg)}
        onClose={() => setPreviewImg(null)}
        src={previewImg?.src ?? null}
        alt={previewImg?.alt ?? ''}
        caption={previewImg?.caption}
      />
    </div>
  );
};
