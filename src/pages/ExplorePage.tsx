import React, { Suspense, lazy, useMemo, useState } from 'react';
import { ArrowRight, List, Map as MapIcon, Search, ThumbsUp } from 'lucide-react';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { StatusLabel } from '../components/StatusLabel';
import { SlidingTabs } from '../components/SlidingTabs';
import { TransitionLink } from '../components/TransitionLink';
import { useCivic } from '../context/CivicContext';
import { getCopy } from '../i18n/translations';
import { CIVIC_CATEGORIES, getCategoryBySlug } from '../lib/categories';
import { JABALPUR_LOCALITIES, getDepartmentById } from '../lib/jabalpur';
import { getActiveSharedTransitionKey } from '../lib/motion';

const LazyLeafletMap = lazy(() => import('../components/LeafletMapPicker'));

export const ExplorePage: React.FC = () => {
  const { language, mode, publicIssues, confirmedIssueIds, toggleConfirmation } = useCivic();
  const copy = getCopy(language);
  const activeSharedKey = getActiveSharedTransitionKey();

  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [localityFilter, setLocalityFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const pageSize = 8;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publicIssues.filter((issue) => {
      if (issue.moderationState !== 'approved') return false;
      if (categoryFilter !== 'all' && issue.categorySlug !== categoryFilter) return false;
      if (statusFilter !== 'all' && issue.status !== statusFilter) return false;
      if (localityFilter !== 'all' && issue.locality !== localityFilter) return false;
      if (q) {
        const hay = `${issue.referenceCode} ${issue.subject} ${issue.locality} ${issue.ward ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, localityFilter, publicIssues, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const mapMarkers = useMemo(
    () =>
      filtered
        .filter((i) => typeof i.generalizedLat === 'number' && typeof i.generalizedLng === 'number')
        .map((i) => ({
          id: i.id,
          label: i.subject,
          locality: i.locality,
          lat: i.generalizedLat as number,
          lng: i.generalizedLng as number,
          status: i.status,
        })),
    [filtered]
  );

  const selectedSheetIssue = useMemo(
    () => (selectedMarkerId ? filtered.find((i) => i.id === selectedMarkerId) ?? null : null),
    [filtered, selectedMarkerId]
  );

  const handleConfirm = async (issueId: string) => {
    setActionError(null);
    try {
      await toggleConfirmation(issueId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to record confirmation.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14283F]">
            {language === 'hi' ? 'सार्वजनिक नागरिक समस्या निर्देशिका' : 'Public Civic Issue Explorer'}
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            {copy.common.privacyNote} ·{' '}
            {mode === 'demo'
              ? language === 'hi'
                ? 'सिम्युलेटेड डेमो डेटा'
                : 'Simulated Demo Records'
              : language === 'hi'
                ? 'लाइव सार्वजनिक सारांश'
                : 'Live Public Summaries'}
          </p>
        </div>

        <SlidingTabs
          ariaLabel="View Mode"
          value={viewMode}
          onChange={setViewMode}
          options={[
            {
              id: 'list',
              label: (
                <>
                  <List className="w-4 h-4" aria-hidden="true" />
                  <span>{language === 'hi' ? 'सूची' : 'List View'}</span>
                </>
              ),
            },
            {
              id: 'map',
              label: (
                <>
                  <MapIcon className="w-4 h-4" aria-hidden="true" />
                  <span>{language === 'hi' ? 'मानचित्र' : 'Map View'}</span>
                </>
              ),
            },
          ]}
        />
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={copy.common.searchPlaceholder}
            aria-label="Search public issues"
            className="nf-input w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087F8C] focus:ring-2 focus:ring-[#087F8C]/15"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="nf-input px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#087F8C]"
        >
          <option value="all">{copy.common.allCategories}</option>
          {CIVIC_CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {language === 'hi' ? c.nameHi : c.nameEn}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by locality"
          value={localityFilter}
          onChange={(e) => {
            setLocalityFilter(e.target.value);
            setPage(1);
          }}
          className="nf-input px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#087F8C]"
        >
          <option value="all">{language === 'hi' ? 'सभी क्षेत्र' : 'All Localities'}</option>
          {JABALPUR_LOCALITIES.map((loc) => (
            <option key={loc.name} value={loc.name}>
              {loc.name} ({loc.ward})
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="nf-input px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#087F8C]"
        >
          <option value="all">{copy.common.allStatuses}</option>
          <option value="submitted">Submitted</option>
          <option value="under_verification">Under Verification</option>
          <option value="work_in_progress">Work in Progress</option>
          <option value="awaiting_citizen_confirmation">Awaiting Confirmation</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      {actionError && (
        <div role="alert" className="nf-status-enter bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-xs text-red-800">
          {actionError}
        </div>
      )}

      {viewMode === 'map' ? (
        <div className="nf-enter bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <p>
              {language === 'hi'
                ? 'सार्वजनिक गोपनीयता के लिए सटीक घर के निर्देशांक लगभग 300 मीटर क्षेत्र में सामान्यीकृत किए गए हैं।'
                : 'Map pins are generalized to ~300m neighborhood grids to protect citizen privacy. Tap any marker to preview.'}
            </p>
            <span className="font-mono text-[#14283F] font-semibold tabular-nums">
              {mapMarkers.length} {language === 'hi' ? 'मानचित्र पिन' : 'pins shown'}
            </span>
          </div>
          <Suspense
            fallback={
              <div className="h-96 bg-slate-100 rounded-xl flex items-center justify-center text-sm text-slate-500 animate-pulse">
                Loading interactive map...
              </div>
            }
          >
            <LazyLeafletMap
              mode="explorer"
              markers={mapMarkers}
              selectedMarkerId={selectedMarkerId}
              onMarkerClick={(id) => setSelectedMarkerId(id)}
              heightClass="h-96"
            />
          </Suspense>
        </div>
      ) : paginated.length === 0 ? (
        <div className="nf-enter bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">{copy.common.empty}</p>
          <TransitionLink to="/report" className="nf-tactile inline-flex px-4 py-2 rounded-lg bg-[#087F8C] text-white text-xs font-semibold">
            {copy.cta.reportIssue}
          </TransitionLink>
        </div>
      ) : (
        <div className="nf-enter space-y-3">
          {paginated.map((issue) => {
            const cat = getCategoryBySlug(issue.categorySlug);
            const dept = getDepartmentById(issue.departmentId);
            const isConfirmed = confirmedIssueIds.includes(issue.id);
            const sharedName = activeSharedKey === `cmp-${issue.id}` ? `cmp-${issue.id}` : undefined;

            return (
              <article
                key={issue.id}
                style={sharedName ? { viewTransitionName: sharedName } : undefined}
                className="nf-card-lift bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="font-mono font-medium text-[#14283F]">{issue.referenceCode}</span>
                    <StatusLabel status={issue.status} language={language} />
                    <span>{issue.locality}{issue.ward ? ` (${issue.ward})` : ''}</span>
                  </div>
                  <h2 className="text-base font-bold text-[#14283F]">
                    <TransitionLink
                      to={`/complaints/${issue.id}`}
                      sharedKey={`cmp-${issue.id}`}
                      className="hover:text-[#087F8C]"
                    >
                      {issue.subject}
                    </TransitionLink>
                  </h2>
                  <p className="text-xs text-slate-600">
                    {language === 'hi' ? cat?.nameHi : cat?.nameEn} · {dept.shortCode} ·{' '}
                    <span className="tabular-nums">{new Date(issue.createdAt).toLocaleDateString()}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleConfirm(issue.id)}
                    aria-pressed={isConfirmed}
                    className={`nf-tactile min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                      isConfirmed
                        ? 'bg-[#E5F3F4] border-[#087F8C] text-[#087F8C]'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="tabular-nums">{issue.confirmationCount}</span>
                    <span>{isConfirmed ? copy.common.confirmed : copy.common.confirmAffectsMe}</span>
                  </button>

                  <TransitionLink
                    to={`/complaints/${issue.id}`}
                    sharedKey={`cmp-${issue.id}`}
                    className="nf-tactile min-h-[40px] inline-flex items-center px-3.5 py-2 rounded-lg bg-[#14283F] text-white text-xs font-semibold hover:bg-[#1e3a5a]"
                  >
                    {language === 'hi' ? 'विवरण' : 'View'}
                  </TransitionLink>
                </div>
              </article>
            );
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="nf-tactile px-3 py-1.5 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="nf-tactile px-3 py-1.5 rounded border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Map Marker -> Native-like Issue Detail Sheet */}
      <BottomSheetModal
        open={Boolean(selectedSheetIssue)}
        onClose={() => setSelectedMarkerId(null)}
        title={selectedSheetIssue?.referenceCode}
        maxWidthClass="md:max-w-md"
      >
        {selectedSheetIssue && (() => {
          const cat = getCategoryBySlug(selectedSheetIssue.categorySlug);
          const dept = getDepartmentById(selectedSheetIssue.departmentId);
          const isConfirmed = confirmedIssueIds.includes(selectedSheetIssue.id);
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusLabel status={selectedSheetIssue.status} language={language} />
                <span className="text-xs text-slate-500">
                  {selectedSheetIssue.locality}
                  {selectedSheetIssue.ward ? ` (${selectedSheetIssue.ward})` : ''}
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-[#14283F] leading-snug">
                  {selectedSheetIssue.subject}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {language === 'hi' ? cat?.nameHi : cat?.nameEn} · {dept.shortCode}
                </p>
              </div>

              {(selectedSheetIssue.beforePhotoUrl || selectedSheetIssue.afterPhotoUrl) && (
                <div className="grid grid-cols-2 gap-2">
                  {selectedSheetIssue.beforePhotoUrl && (
                    <img
                      src={selectedSheetIssue.beforePhotoUrl}
                      alt={`Before repair for ${selectedSheetIssue.subject}`}
                      className="w-full h-24 object-cover rounded-lg border border-slate-200"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  {selectedSheetIssue.afterPhotoUrl && (
                    <img
                      src={selectedSheetIssue.afterPhotoUrl}
                      alt={`After repair for ${selectedSheetIssue.subject}`}
                      className="w-full h-24 object-cover rounded-lg border border-slate-200"
                      referrerPolicy="no-referrer"
                    />
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleConfirm(selectedSheetIssue.id)}
                  aria-pressed={isConfirmed}
                  className={`nf-tactile min-h-[40px] flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    isConfirmed
                      ? 'bg-[#E5F3F4] border-[#087F8C] text-[#087F8C]'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">{selectedSheetIssue.confirmationCount}</span>
                  <span>{isConfirmed ? copy.common.confirmed : copy.common.confirmAffectsMe}</span>
                </button>

                <TransitionLink
                  to={`/complaints/${selectedSheetIssue.id}`}
                  sharedKey={`cmp-${selectedSheetIssue.id}`}
                  onClick={() => setSelectedMarkerId(null)}
                  className="nf-tactile min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#087F8C] hover:bg-[#066974] text-white text-xs font-semibold whitespace-nowrap"
                >
                  <span>{language === 'hi' ? 'विवरण देखें' : 'Inspect Timeline'}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </TransitionLink>
              </div>
            </div>
          );
        })()}
      </BottomSheetModal>
    </div>
  );
};
