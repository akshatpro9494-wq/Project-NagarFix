import React, { useMemo, useState } from 'react';
import { CheckSquare, ClipboardList, Search, Wrench } from 'lucide-react';
import { SlidingTabs } from '../components/SlidingTabs';
import { StatusLabel } from '../components/StatusLabel';
import { TransitionLink } from '../components/TransitionLink';
import { useCivic } from '../context/CivicContext';
import { JABALPUR_DEPARTMENTS, getDepartmentById } from '../lib/jabalpur';
import { getAllowedNextStatuses, STATUS_METADATA } from '../lib/stateMachine';
import { compressAndStripExif } from '../lib/redaction';
import type { Complaint, ComplaintStatus } from '../types/civic';

export const OfficerPortalPage: React.FC = () => {
  const {
    language,
    mode,
    activeActorRole,
    staffProfile,
    isDistrictAdmin,
    complaints,
    transitionComplaint,
  } = useCivic();

  const [queueFilter, setQueueFilter] = useState<'all' | 'verification' | 'assigned' | 'wip' | 'urgent'>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('verified');
  const [note, setNote] = useState('');
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [afterPhotoUrl, setAfterPhotoUrl] = useState<string | undefined>(undefined);
  const [reassignDeptId, setReassignDeptId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const scopedComplaints = useMemo(() => {
    if (isDistrictAdmin) return complaints;
    if (!staffProfile) return [];
    return complaints.filter(
      (c) =>
        c.assignedDepartmentId === staffProfile.departmentId ||
        c.suggestedDepartmentId === staffProfile.departmentId
    );
  }, [complaints, isDistrictAdmin, staffProfile]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedComplaints.filter((c) => {
      if (queueFilter === 'verification' && !['submitted', 'under_verification'].includes(c.status)) return false;
      if (queueFilter === 'assigned' && c.status !== 'assigned') return false;
      if (queueFilter === 'wip' && c.status !== 'work_in_progress') return false;
      if (queueFilter === 'urgent' && !['high', 'critical'].includes(c.urgency)) return false;
      if (q) {
        const hay = `${c.referenceCode} ${c.subject} ${c.locality} ${c.ward ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [queueFilter, scopedComplaints, search]);

  const selected: Complaint | null =
    scopedComplaints.find((c) => c.id === selectedId) ?? filtered[0] ?? null;

  const allowedTransitions = selected
    ? getAllowedNextStatuses(selected.status, activeActorRole, { externalForwardingEnabled: false })
    : [];

  const effectiveNextStatus: ComplaintStatus = allowedTransitions.includes(nextStatus)
    ? nextStatus
    : allowedTransitions[0] ?? selected?.status ?? 'verified';

  const handleSelectComplaint = (c: Complaint) => {
    setSelectedId(c.id);
    const nexts = getAllowedNextStatuses(c.status, activeActorRole, { externalForwardingEnabled: false });
    setNextStatus(nexts[0] ?? c.status);
    setReassignDeptId(c.assignedDepartmentId);
    setNote('');
    setResolutionSummary(c.resolutionSummary || '');
    setAfterPhotoUrl(undefined);
    setFeedback(null);
  };

  const handleAfterPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressAndStripExif(file);
      setAfterPhotoUrl(res.dataUrl);
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Invalid photo.' });
    }
  };

  const handleTransition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      await transitionComplaint({
        complaintId: selected.id,
        toStatus: effectiveNextStatus,
        note: note.trim(),
        assignedDepartmentId: reassignDeptId && reassignDeptId !== selected.assignedDepartmentId ? reassignDeptId : undefined,
        assignedOfficerUid: staffProfile?.uid,
        resolutionSummary: resolutionSummary.trim() || undefined,
        afterPhotoUrl,
      });
      setNote('');
      setFeedback({
        type: 'ok',
        text: `Complaint ${selected.referenceCode} updated to ${effectiveNextStatus.replace(/_/g, ' ')}.`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const deptLabel = staffProfile ? getDepartmentById(staffProfile.departmentId).nameEn : 'District Oversight';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold text-[#087F8C]">
            Officer Workspace · {mode === 'demo' ? 'Simulated Demo Department' : 'Live Department Queue'}
          </p>
          <h1 className="text-2xl font-bold text-[#14283F]">{deptLabel}</h1>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600 tabular-nums">
          <span>Queue: <strong className="text-[#14283F]">{scopedComplaints.length}</strong></span>
          <span>Pending Verification: <strong className="text-amber-700">{scopedComplaints.filter((c) => ['submitted', 'under_verification'].includes(c.status)).length}</strong></span>
          <span>Urgent: <strong className="text-red-700">{scopedComplaints.filter((c) => ['high', 'critical'].includes(c.urgency)).length}</strong></span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SlidingTabs
          ariaLabel="Officer Queue Filters"
          value={queueFilter}
          onChange={setQueueFilter}
          options={[
            { id: 'all', label: 'All Assigned' },
            { id: 'verification', label: 'Pending Verification' },
            { id: 'assigned', label: 'Assigned' },
            { id: 'wip', label: 'Work in Progress' },
            { id: 'urgent', label: 'Urgent / Critical' },
          ]}
        />

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter reference, subject, ward..."
            aria-label="Filter officer queue"
            className="nf-input w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#087F8C]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Queue List */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 h-fit">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600">
              No complaints in this department queue.
            </div>
          ) : (
            filtered.map((c) => {
              const isSelected = selected?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectComplaint(c)}
                  className={`nf-tactile-subtle w-full text-left p-4 cursor-pointer ${
                    isSelected ? 'bg-[#E5F3F4]/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#087F8C]">{c.referenceCode}</span>
                    <StatusLabel status={c.status} language={language} />
                  </div>
                  <p className="mt-1 text-sm font-bold text-[#14283F] line-clamp-1">{c.subject}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {c.locality}{c.ward ? ` (${c.ward})` : ''} · Priority: <span className="capitalize font-medium">{c.urgency}</span>
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Action Panel */}
        <div className="lg:col-span-6">
          {!selected ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              Select a complaint from the queue to verify, assign, or record resolution evidence.
            </div>
          ) : (
            <form key={selected.id} onSubmit={handleTransition} className="nf-enter bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <span className="font-mono text-xs font-semibold text-[#087F8C]">{selected.referenceCode}</span>
                  <h2 className="text-lg font-bold text-[#14283F] mt-0.5">{selected.subject}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selected.locality}{selected.ward ? ` (${selected.ward})` : ''} · Rev #{selected.revision}
                  </p>
                </div>
                <TransitionLink
                  to={`/complaints/${selected.id}`}
                  sharedKey={`cmp-${selected.id}`}
                  className="nf-tactile-subtle text-xs font-semibold text-[#087F8C] underline shrink-0"
                >
                  Full Record
                </TransitionLink>
              </div>

              <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
                {selected.description}
              </p>

              {allowedTransitions.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No officer transitions available from current state ({STATUS_METADATA[selected.status].labelEn}).
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="officer-next-status" className="block text-xs font-semibold text-[#14283F] mb-1">
                        Next Lifecycle Action
                      </label>
                      <select
                        id="officer-next-status"
                        value={effectiveNextStatus}
                        onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                        className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#087F8C]"
                      >
                        {allowedTransitions.map((st) => (
                          <option key={st} value={st}>
                            {STATUS_METADATA[st].labelEn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="officer-reassign-dept" className="block text-xs font-semibold text-[#14283F] mb-1">
                        Department Assignment
                      </label>
                      <select
                        id="officer-reassign-dept"
                        value={reassignDeptId || selected.assignedDepartmentId}
                        onChange={(e) => setReassignDeptId(e.target.value)}
                        className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#087F8C]"
                      >
                        {JABALPUR_DEPARTMENTS.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.shortCode} — {d.nameEn.replace(' (Suggested)', '')}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="officer-action-note" className="block text-xs font-semibold text-[#14283F] mb-1">
                      Official Update / Verification Note *
                    </label>
                    <textarea
                      id="officer-action-note"
                      rows={2}
                      required
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Document inspection findings, clarification request, or work schedule..."
                      className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087F8C]"
                    />
                  </div>

                  {['resolution_submitted', 'awaiting_citizen_confirmation'].includes(effectiveNextStatus) && (
                    <div className="nf-enter space-y-3 bg-emerald-50/60 border border-emerald-200 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                        <CheckSquare className="w-4 h-4" aria-hidden="true" />
                        <span>Resolution Evidence Required</span>
                      </div>
                      <textarea
                        rows={2}
                        required
                        value={resolutionSummary}
                        onChange={(e) => setResolutionSummary(e.target.value)}
                        placeholder="Describe completed physical repair or service restoration (min 10 chars)..."
                        className="nf-input w-full px-3 py-2 text-sm bg-white border border-emerald-300 rounded-lg"
                      />
                      <div>
                        <label className="block text-xs font-medium text-emerald-900 mb-1">
                          Completion Photo (Optional, EXIF stripped)
                        </label>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleAfterPhoto}
                          className="text-xs text-slate-700"
                        />
                      </div>
                    </div>
                  )}

                  {feedback && (
                    <p
                      role="status"
                      className={`nf-status-enter text-xs font-medium px-3 py-2 rounded-lg ${
                        feedback.type === 'ok'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-red-50 text-red-800 border border-red-200'
                      }`}
                    >
                      {feedback.text}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="nf-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#087F8C] hover:bg-[#066974] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      {effectiveNextStatus === 'work_in_progress' ? (
                        <Wrench className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ClipboardList className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>{submitting ? 'Saving...' : 'Record State Transition'}</span>
                    </button>
                  </div>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
