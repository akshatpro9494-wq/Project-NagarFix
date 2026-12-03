import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Compass,
  FileCheck2,
  MapPin,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useParams, useSearchParams } from 'react-router-dom';
import { CategoryIcon } from '../components/CategoryIcon';
import { ImagePreviewModal } from '../components/ImagePreviewModal';
import { SlidingTabs } from '../components/SlidingTabs';
import { TransitionLink, useTransitionNavigate } from '../components/TransitionLink';
import { useCivic } from '../context/CivicContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { getCopy } from '../i18n/translations';
import { CIVIC_CATEGORIES, getCategoryBySlug } from '../lib/categories';
import { deleteOfflineDraft, listOfflineDrafts, saveOfflineDraft } from '../lib/draftStore';
import { JABALPUR_LOCALITIES } from '../lib/jabalpur';
import { compressAndStripExif, findPotentialDuplicates } from '../lib/redaction';
import { assessUrgencySuggestion, suggestDepartmentRouting } from '../lib/routing';
import type { LocationMethod, OfflineDraft, UrgencyLevel } from '../types/civic';

const LazyLeafletMap = lazy(() => import('../components/LeafletMapPicker'));

export const ReportPage: React.FC = () => {
  const { category: paramCategory } = useParams<{ category?: string }>();
  const [searchParams] = useSearchParams();
  const transitionNavigate = useTransitionNavigate();

  const {
    language,
    mode,
    firebaseUser,
    publicIssues,
    routingRules,
    createComplaint,
  } = useCivic();

  const isOnline = useOnlineStatus();
  const copy = getCopy(language);

  const [step, setStep] = useState<number>(paramCategory ? 1 : 0);
  const [draftId, setDraftId] = useState<string>(() => searchParams.get('draftId') || `draft_${Date.now()}`);
  const [idempotencyKey] = useState<string>(() => `idem_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`);

  const [categorySlug, setCategorySlug] = useState<string>(paramCategory || 'roads-and-potholes');
  const [subcategory, setSubcategory] = useState<string>(searchParams.get('sub') || '');
  const [subject, setSubject] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [immediateHazard, setImmediateHazard] = useState<boolean>(false);
  const [urgency, setUrgency] = useState<UrgencyLevel>('medium');

  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoSizeBytes, setPhotoSizeBytes] = useState<number>(0);
  const [redactedConfirmed, setRedactedConfirmed] = useState<boolean>(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [locationMethod, setLocationMethod] = useState<LocationMethod>('manual');
  const [city] = useState<string>('Jabalpur');
  const [locality, setLocality] = useState<string>('');
  const [ward, setWard] = useState<string>('');
  const [road, setRoad] = useState<string>('');
  const [landmark, setLandmark] = useState<string>('');
  const [locationInstructions, setLocationInstructions] = useState<string>('');
  const [lat, setLat] = useState<number | undefined>(undefined);
  const [lng, setLng] = useState<number | undefined>(undefined);

  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [gpsMessage, setGpsMessage] = useState<string>('');

  const [aiConsent, setAiConsent] = useState<boolean>(false);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiResult, setAiResult] = useState<{
    suggestedCategorySlug: string;
    suggestedUrgency: UrgencyLevel;
    conciseSummary: string;
    missingDetailsHints: string[];
    disclaimer: string;
  } | null>(null);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [draftSavedBanner, setDraftSavedBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [duplicateIgnored, setDuplicateIgnored] = useState<boolean>(false);

  // Load saved offline draft if ?draftId= is present
  useEffect(() => {
    const targetDraftId = searchParams.get('draftId');
    if (!targetDraftId) return;
    listOfflineDrafts().then((drafts) => {
      const match = drafts.find((d) => d.id === targetDraftId);
      if (!match) return;
      setDraftId(match.id);
      setCategorySlug(match.categorySlug);
      setSubcategory(match.subcategory);
      setSubject(match.subject);
      setDescription(match.description);
      setUrgency(match.urgency);
      setImmediateHazard(match.immediateHazard);
      setLocality(match.locality);
      setWard(match.ward);
      setRoad(match.road);
      setLandmark(match.landmark);
      setLocationInstructions(match.locationInstructions);
      setLocationMethod(match.locationMethod);
      setLat(match.lat);
      setLng(match.lng);
      if (match.attachment) {
        setPhotoDataUrl(match.attachment.dataUrl);
        setPhotoSizeBytes(match.attachment.sizeBytes);
        setRedactedConfirmed(match.attachment.redactedConfirmed);
      }
      setStep(1);
    });
  }, [searchParams]);

  const activeCategory = getCategoryBySlug(categorySlug) ?? CIVIC_CATEGORIES[0];

  const routingPreview = useMemo(
    () =>
      suggestDepartmentRouting(
        { categorySlug, locality, ward, road, urgency },
        routingRules
      ),
    [categorySlug, locality, road, routingRules, urgency, ward]
  );

  const urgencyPreview = useMemo(
    () => assessUrgencySuggestion({ categorySlug, immediateHazard, description }),
    [categorySlug, description, immediateHazard]
  );

  const duplicateCandidates = useMemo(() => {
    if (!locality.trim() || subject.trim().length < 5) return [];
    return findPotentialDuplicates({ categorySlug, subject, description, locality }, publicIssues);
  }, [categorySlug, description, locality, publicIssues, subject]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = await compressAndStripExif(file);
      setPhotoDataUrl(processed.dataUrl);
      setPhotoSizeBytes(processed.sizeBytes);
      setRedactedConfirmed(false);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleRequestGps = () => {
    if (!('geolocation' in navigator)) {
      setGpsStatus('error');
      setGpsMessage('Geolocation is not supported by this browser. Please enter location manually.');
      return;
    }

    setGpsStatus('loading');
    setGpsMessage('Requesting current coordinates...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(5));
        const nextLng = Number(pos.coords.longitude.toFixed(5));
        setLat(nextLat);
        setLng(nextLng);

        let nearest = JABALPUR_LOCALITIES[0];
        let minD = Infinity;
        for (const loc of JABALPUR_LOCALITIES) {
          const d = Math.hypot(loc.lat - nextLat, loc.lng - nextLng);
          if (d < minD) {
            minD = d;
            nearest = loc;
          }
        }
        if (!locality) setLocality(nearest.name);
        if (!ward) setWard(nearest.ward);

        setGpsStatus('success');
        setGpsMessage(
          `Captured coordinates (${nextLat}, ${nextLng}), accuracy ~${Math.round(pos.coords.accuracy)}m. Please review locality below.`
        );
      },
      (err) => {
        setGpsStatus('error');
        if (err.code === err.PERMISSION_DENIED) {
          setGpsMessage('Location permission denied. You can continue using Manual Entry or Interactive Map.');
        } else if (err.code === err.TIMEOUT) {
          setGpsMessage('GPS request timed out. Please try again or enter locality manually.');
        } else {
          setGpsMessage('Coordinates unavailable. Manual locality entry works reliably offline.');
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 }
    );
  };

  const handleRunAiAssist = async () => {
    setAiMessage(null);
    if (!aiConsent) {
      setAiMessage('Please confirm consent before sending issue text for optional AI classification.');
      return;
    }
    if (subject.trim().length < 3 || description.trim().length < 10) {
      setAiMessage('Enter a brief subject and description first so AI can suggest improvements.');
      return;
    }

    setAiLoading(true);
    try {
      const resp = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: subject.trim(),
          description: description.trim(),
          locality: locality.trim() || undefined,
          consentGiven: true,
          language,
        }),
      });
      const json = await resp.json();
      if (!resp.ok || !json.ok) {
        setAiMessage(json.error?.message || 'Optional AI helper unavailable right now.');
      } else {
        setAiResult(json.data);
      }
    } catch {
      setAiMessage('Network error contacting AI helper. Reporting continues normally without AI.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveDraft = async () => {
    const draft: OfflineDraft = {
      id: draftId,
      categorySlug,
      subcategory,
      subject,
      description,
      urgency,
      immediateHazard,
      city,
      locality,
      ward,
      road,
      landmark,
      locationInstructions,
      locationMethod,
      lat,
      lng,
      attachment: photoDataUrl
        ? { dataUrl: photoDataUrl, mimeType: 'image/jpeg', sizeBytes: photoSizeBytes, redactedConfirmed }
        : undefined,
      draftStatus: subject.trim().length >= 5 && description.trim().length >= 10 && locality.trim().length >= 2
        ? 'ready_to_submit'
        : 'saved_locally',
      updatedAt: new Date().toISOString(),
    };
    await saveOfflineDraft(draft);
    setDraftSavedBanner(
      language === 'hi'
        ? 'ड्राफ्ट आपके डिवाइस में सुरक्षित रूप से सहेजा गया है (सर्वर पर नहीं भेजा गया)।'
        : 'Draft saved locally on this device (not submitted to server yet).'
    );
  };

  const validateStep = (targetStep: number): boolean => {
    setFormError(null);
    if (targetStep >= 2 && step === 1) {
      if (subject.trim().length < 5) {
        setFormError(language === 'hi' ? 'कृपया कम से कम 5 अक्षरों का विषय लिखें।' : 'Subject must be at least 5 characters.');
        return false;
      }
      if (description.trim().length < 10) {
        setFormError(language === 'hi' ? 'कृपया कम से कम 10 अक्षरों का विवरण लिखें।' : 'Description must be at least 10 characters.');
        return false;
      }
    }
    if (targetStep >= 4 && step === 3) {
      if (locality.trim().length < 2) {
        setFormError(language === 'hi' ? 'कृपया क्षेत्र या मोहल्ले का नाम दर्ज करें।' : 'Please enter or choose a locality/neighborhood in Jabalpur.');
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async () => {
    setFormError(null);
    if (subject.trim().length < 5 || description.trim().length < 10 || locality.trim().length < 2) {
      setFormError('Please ensure subject, description, and locality are filled out completely.');
      return;
    }
    if (!isOnline && mode === 'live') {
      setFormError('You are currently offline. Save your draft locally and submit once back online.');
      return;
    }
    if (mode === 'live' && !firebaseUser) {
      setFormError('Please sign in with Google to submit a live complaint, or switch to Demo Sandbox above.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createComplaint({
        idempotencyKey,
        categorySlug,
        subcategory: subcategory || undefined,
        subject: subject.trim(),
        description: description.trim(),
        urgency: immediateHazard ? 'critical' : urgency,
        immediateHazard,
        city,
        locality: locality.trim(),
        ward: ward.trim() || undefined,
        road: road.trim() || undefined,
        landmark: landmark.trim() || undefined,
        locationInstructions: locationInstructions.trim() || undefined,
        locationMethod,
        lat,
        lng,
        beforePhotoUrl: photoDataUrl,
      });

      await deleteOfflineDraft(draftId);
      transitionNavigate(`/complaints/${created.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Submission failed. Your entered details have been preserved.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#14283F]">{copy.report.title}</h1>
          <p className="text-xs text-slate-600 mt-1">
            {mode === 'demo'
              ? 'Demo Sandbox Mode — Reports created here stay isolated in your browser.'
              : 'Live Firestore Mode — Validated reference ID is issued upon durable persistence.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveDraft}
          className="nf-tactile inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#14283F] cursor-pointer"
        >
          <Save className="w-4 h-4 text-[#087F8C]" aria-hidden="true" />
          <span>{copy.cta.saveDraft}</span>
        </button>
      </div>

      {/* Stepper Indicator + GPU Progress Bar */}
      <nav aria-label="Report Progress" className="space-y-2">
        <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {copy.report.steps.map((label, idx) => {
            const active = idx === step;
            const completed = idx < step;
            return (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => {
                    if (idx < step || validateStep(idx)) setStep(idx);
                  }}
                  aria-current={active ? 'step' : undefined}
                  className={`nf-tactile w-full text-left px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                    active
                      ? 'bg-[#14283F] text-white border-[#14283F]'
                      : completed
                        ? 'bg-[#E5F3F4] text-[#087F8C] border-[#087F8C]/30'
                        : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span className="font-mono mr-1.5">{idx + 1}.</span>
                  <span className="truncate">{label}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="h-1 w-full bg-slate-200/80 rounded-full overflow-hidden" aria-hidden="true">
          <div
            className="nf-progress-bar h-full w-full bg-[#087F8C] rounded-full"
            style={{ transform: `scaleX(${(step + 1) / 5})` }}
          />
        </div>
      </nav>

      {draftSavedBanner && (
        <div role="status" className="nf-status-enter bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 text-xs text-emerald-900 flex items-center justify-between gap-2">
          <span>{draftSavedBanner}</span>
          <TransitionLink to="/drafts" className="font-semibold underline">
            View Drafts
          </TransitionLink>
        </div>
      )}

      {formError && (
        <div role="alert" className="nf-status-enter bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-xs font-medium text-red-800">
          {formError}
        </div>
      )}

      <div key={step} className="nf-enter">
        {/* Stage 0: Category Selection */}
        {step === 0 && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#14283F]">
                {language === 'hi' ? 'चरण 1: समस्या की श्रेणी चुनें' : 'Step 1: Choose Civic Category'}
              </h2>
              <p className="text-xs text-slate-600">
                {language === 'hi'
                  ? 'उचित श्रेणी चुनने से सही विभाग सुझाव मिलने में मदद मिलती है।'
                  : 'Picking the closest category helps suggest the right municipal or utility desk.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {CIVIC_CATEGORIES.map((cat) => {
                const selected = cat.slug === categorySlug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => {
                      setCategorySlug(cat.slug);
                      setSubcategory('');
                    }}
                    aria-pressed={selected}
                    className={`nf-tactile p-3.5 rounded-xl border text-left flex items-start gap-3 cursor-pointer ${
                      selected
                        ? 'bg-[#E5F3F4] border-[#087F8C] ring-1 ring-[#087F8C]'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-150 ${selected ? 'bg-[#087F8C] text-white' : 'bg-slate-100 text-[#14283F]'}`}>
                      <CategoryIcon name={cat.iconName} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#14283F]">
                        {language === 'hi' ? cat.nameHi : cat.nameEn}
                      </p>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                        {language === 'hi' ? cat.shortDescHi : cat.shortDescEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="nf-tactile px-6 py-2.5 rounded-lg bg-[#087F8C] hover:bg-[#066974] text-white text-sm font-semibold cursor-pointer"
              >
                {copy.cta.next}
              </button>
            </div>
          </section>
        )}

        {/* Stage 1: Details */}
        {step === 1 && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-[#14283F]">
                  {language === 'hi' ? 'चरण 2: समस्या का विवरण दें' : 'Step 2: Describe the Problem'}
                </h2>
                <p className="text-xs text-[#087F8C] font-medium mt-0.5">
                  {language === 'hi' ? activeCategory.nameHi : activeCategory.nameEn}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="subcategory-select" className="block text-xs font-semibold text-[#14283F] mb-1.5">
                  {language === 'hi' ? 'उप-श्रेणी (वैकल्पिक)' : 'Subcategory (Optional)'}
                </label>
                <select
                  id="subcategory-select"
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#087F8C]"
                >
                  <option value="">{language === 'hi' ? 'कोई एक चुनें...' : 'Select specific issue type...'}</option>
                  {activeCategory.subcategories.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {language === 'hi' ? sub.labelHi : sub.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="urgency-select" className="block text-xs font-semibold text-[#14283F] mb-1.5">
                  {language === 'hi' ? 'प्राथमिकता स्तर' : 'Urgency Assessment'}
                </label>
                <select
                  id="urgency-select"
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                  className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#087F8C]"
                >
                  <option value="low">Low — Routine upkeep</option>
                  <option value="medium">Medium — Standard civic issue</option>
                  <option value="high">High — Essential service disruption</option>
                  <option value="critical">Critical — Immediate safety hazard</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="issue-subject" className="block text-xs font-semibold text-[#14283F] mb-1.5">
                {language === 'hi' ? 'संक्षिप्त विषय *' : 'Issue Subject *'}
              </label>
              <input
                id="issue-subject"
                type="text"
                maxLength={160}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={
                  language === 'hi'
                    ? 'उदा. सिविल लाइंस मुख्य मार्ग पर गहरा गड्ढा'
                    : 'e.g., Deep pothole near Civil Lines main crossing'
                }
                className="nf-input w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087F8C] focus:ring-2 focus:ring-[#087F8C]/15"
              />
              <p className="mt-1 text-[11px] text-slate-500 tabular-nums">{subject.length}/160</p>
            </div>

            <div>
              <label htmlFor="issue-description" className="block text-xs font-semibold text-[#14283F] mb-1.5">
                {language === 'hi' ? 'विस्तृत विवरण *' : 'Detailed Description *'}
              </label>
              <textarea
                id="issue-description"
                rows={4}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  language === 'hi'
                    ? 'समस्या कब से है, कितना क्षेत्र प्रभावित है और कोई नजदीकी पहचान लिखें...'
                    : 'Describe what is damaged, since when, and how it impacts commuters or residents...'
                }
                className="nf-input w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087F8C] focus:ring-2 focus:ring-[#087F8C]/15"
              />
              <p className="mt-1 text-[11px] text-slate-500 tabular-nums">{description.length}/2000</p>
            </div>

            {/* Immediate Hazard Check & Emergency Disclaimer */}
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-amber-950">
                <input
                  type="checkbox"
                  checked={immediateHazard}
                  onChange={(e) => {
                    setImmediateHazard(e.target.checked);
                    if (e.target.checked) setUrgency('critical');
                  }}
                  className="mt-0.5 rounded border-amber-400"
                />
                <span>{language === 'hi' ? activeCategory.urgencyQuestionHi : activeCategory.urgencyQuestionEn}</span>
              </label>
              <p className="text-[11px] text-amber-900 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{copy.report.emergencyWarning}</span>
              </p>
            </div>

            {/* Optional Consent-Based Gemini Assist */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#14283F]">
                  <Sparkles className="w-4 h-4 text-[#087F8C]" aria-hidden="true" />
                  <span>{language === 'hi' ? 'वैकल्पिक AI वर्गीकरण सहायता' : 'Optional AI Classification Helper'}</span>
                </div>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleRunAiAssist}
                  className="nf-tactile px-3 py-1.5 rounded-md bg-white border border-slate-300 text-xs font-semibold text-[#14283F] hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  {aiLoading ? 'Checking...' : language === 'hi' ? 'सुझाव प्राप्त करें' : 'Suggest Category & Details'}
                </button>
              </div>
              <label className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiConsent}
                  onChange={(e) => setAiConsent(e.target.checked)}
                />
                <span>
                  {language === 'hi'
                    ? 'मैं केवल गैर-निजी विषय और विवरण AI सुझाव हेतु भेजने की सहमति देता/देती हूं।'
                    : 'I consent to send non-personal subject/description text to obtain advisory suggestions.'}
                </span>
              </label>
              {aiMessage && <p className="text-xs text-slate-600">{aiMessage}</p>}
              {aiResult && (
                <div className="nf-enter bg-white border border-slate-200 rounded-lg p-3 text-xs space-y-1.5">
                  <p className="font-semibold text-[#087F8C]">
                    Suggested: {aiResult.suggestedCategorySlug} · Urgency: {aiResult.suggestedUrgency}
                  </p>
                  <p className="text-slate-700">{aiResult.conciseSummary}</p>
                  {aiResult.missingDetailsHints.length > 0 && (
                    <ul className="list-disc pl-4 text-slate-600">
                      {aiResult.missingDetailsHints.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  )}
                  <div className="pt-1 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setCategorySlug(aiResult.suggestedCategorySlug);
                        setUrgency(aiResult.suggestedUrgency);
                      }}
                      className="font-semibold text-[#087F8C] underline cursor-pointer"
                    >
                      Apply suggestion
                    </button>
                    <span className="text-[11px] text-slate-500">{aiResult.disclaimer}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="nf-tactile px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copy.cta.back}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (validateStep(2)) setStep(2);
                }}
                className="nf-tactile px-6 py-2.5 rounded-lg bg-[#087F8C] hover:bg-[#066974] text-white text-sm font-semibold cursor-pointer"
              >
                {copy.cta.next}
              </button>
            </div>
          </section>
        )}

        {/* Stage 2: Optional Photo */}
        {step === 2 && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#14283F]">
                {language === 'hi' ? 'चरण 3: फ़ोटो संलग्न करें (वैकल्पिक)' : `Step 3: ${copy.report.optionalPhoto}`}
              </h2>
              <p className="mt-1 text-xs text-slate-600">{copy.report.exifNotice}</p>
            </div>

            {!photoDataUrl ? (
              <label className="nf-card-lift border-2 border-dashed border-slate-300 hover:border-[#087F8C] rounded-xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer bg-slate-50/70 transition-colors">
                <Camera className="w-8 h-8 text-[#087F8C]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#14283F]">
                  {language === 'hi' ? 'फ़ोटो चुनें या कैमरा खोलें' : 'Choose or Capture Photo (JPEG/PNG/WebP)'}
                </span>
                <span className="text-xs text-slate-500">
                  {language === 'hi' ? 'फ़ोटो अनिवार्य नहीं है — आप इसे छोड़कर आगे बढ़ सकते हैं' : 'Optional — you can skip and submit a text-only report'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  onChange={handlePhotoChange}
                  className="sr-only"
                />
              </label>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="nf-tactile relative rounded-xl overflow-hidden border border-slate-200 max-w-md w-full bg-slate-100 block cursor-pointer focus-visible:outline-2 focus-visible:outline-[#087F8C]"
                >
                  <img
                    src={photoDataUrl}
                    alt="Complaint attachment preview"
                    className="w-full h-56 object-cover"
                    referrerPolicy="no-referrer"
                  />
                </button>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                  <span className="tabular-nums">
                    Compressed size: {(photoSizeBytes / 1024).toFixed(1)} KB (EXIF stripped)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoDataUrl(undefined);
                      setPhotoSizeBytes(0);
                    }}
                    className="nf-tactile-subtle inline-flex items-center gap-1 text-red-700 font-semibold hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove photo</span>
                  </button>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={redactedConfirmed}
                    onChange={(e) => setRedactedConfirmed(e.target.checked)}
                  />
                  <span>
                    {language === 'hi'
                      ? 'मैंने पुष्टि की है कि फ़ोटो में किसी का चेहरा या निजी वाहन नंबर प्लेट स्पष्ट नहीं है।'
                      : 'I confirm this photo avoids identifiable faces or personal vehicle plates.'}
                  </span>
                </label>
              </div>
            )}

            {photoError && (
              <p role="alert" className="text-xs text-red-700 font-medium">
                {photoError}
              </p>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="nf-tactile px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copy.cta.back}
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="nf-tactile px-6 py-2.5 rounded-lg bg-[#087F8C] hover:bg-[#066974] text-white text-sm font-semibold cursor-pointer"
              >
                {photoDataUrl ? copy.cta.next : language === 'hi' ? 'फ़ोटो छोड़ें और आगे बढ़ें' : 'Skip Photo & Continue'}
              </button>
            </div>
          </section>
        )}

        {/* Stage 3: Location Selection (Manual, GPS, Interactive Map) */}
        {step === 3 && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#14283F]">
                {language === 'hi' ? 'चरण 4: समस्या का स्थान चुनें' : 'Step 4: Specify Issue Location'}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {language === 'hi'
                  ? 'आपको अपने घर का निजी पता देने की आवश्यकता नहीं है—सड़क, मोहल्ला या नजदीकी लैंडमार्क काफी है।'
                  : 'You do not need to enter your residential address—locality, street, or nearby landmark is sufficient.'}
              </p>
            </div>

            <SlidingTabs
              ariaLabel="Location Methods"
              value={locationMethod}
              onChange={setLocationMethod}
              options={(['manual', 'gps', 'map'] as LocationMethod[]).map((m) => ({
                id: m,
                label: copy.report.locationModes[m],
              }))}
            />

            {locationMethod === 'gps' && (
              <div className="nf-enter bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-600">
                    <p className="font-semibold text-[#14283F]">One-time Browser GPS Capture</p>
                    <p>Permission is requested only when you click below; NagarFix never tracks continuously.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRequestGps}
                    disabled={gpsStatus === 'loading'}
                    className="nf-tactile inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#087F8C] text-white text-xs font-semibold hover:bg-[#066974] cursor-pointer"
                  >
                    <Compass className="w-4 h-4" aria-hidden="true" />
                    <span>{gpsStatus === 'loading' ? 'Locating...' : 'Use Current Location'}</span>
                  </button>
                </div>
                {gpsMessage && (
                  <p className={`nf-status-enter text-xs font-medium ${gpsStatus === 'error' ? 'text-amber-800' : 'text-[#087F8C]'}`}>
                    {gpsMessage}
                  </p>
                )}
              </div>
            )}

            {locationMethod === 'map' && (
              <Suspense fallback={<div className="h-72 bg-slate-100 rounded-xl flex items-center justify-center text-sm text-slate-500 animate-pulse">Loading Jabalpur map...</div>}>
                <LazyLeafletMap
                  mode="picker"
                  selectedLat={lat}
                  selectedLng={lng}
                  onSelectCoordinates={(nextLat, nextLng, nearest) => {
                    setLat(nextLat);
                    setLng(nextLng);
                    if (nearest) {
                      setLocality(nearest);
                      const found = JABALPUR_LOCALITIES.find((l) => l.name === nearest);
                      if (found) setWard(found.ward);
                    }
                  }}
                />
              </Suspense>
            )}

            {/* Always allow manual review & editing regardless of mode */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label htmlFor="loc-locality" className="block text-xs font-semibold text-[#14283F] mb-1.5">
                  {language === 'hi' ? 'मोहल्ला / क्षेत्र (जबलपुर) *' : 'Locality / Area (Jabalpur) *'}
                </label>
                <input
                  id="loc-locality"
                  list="jabalpur-localities-list"
                  value={locality}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLocality(val);
                    const matched = JABALPUR_LOCALITIES.find((l) => l.name.toLowerCase() === val.toLowerCase());
                    if (matched && !ward) setWard(matched.ward);
                  }}
                  placeholder="e.g., Civil Lines, Vijay Nagar, Garha"
                  className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087F8C] focus:ring-2 focus:ring-[#087F8C]/15"
                />
                <datalist id="jabalpur-localities-list">
                  {JABALPUR_LOCALITIES.map((l) => (
                    <option key={l.name} value={l.name} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="loc-ward" className="block text-xs font-semibold text-[#14283F] mb-1.5">
                  {language === 'hi' ? 'वार्ड संख्या (यदि ज्ञात हो)' : 'Ward (if known)'}
                </label>
                <input
                  id="loc-ward"
                  type="text"
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  placeholder="e.g., Ward 14"
                  className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087F8C] focus:ring-2 focus:ring-[#087F8C]/15"
                />
              </div>

              <div>
                <label htmlFor="loc-road" className="block text-xs font-semibold text-[#14283F] mb-1.5">
                  {language === 'hi' ? 'सड़क / मार्ग' : 'Road / Street'}
                </label>
                <input
                  id="loc-road"
                  type="text"
                  value={road}
                  onChange={(e) => setRoad(e.target.value)}
                  placeholder="e.g., Stadium Approach Road"
                  className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087F8C] focus:ring-2 focus:ring-[#087F8C]/15"
                />
              </div>

              <div>
                <label htmlFor="loc-landmark" className="block text-xs font-semibold text-[#14283F] mb-1.5">
                  {language === 'hi' ? 'नजदीकी पहचान (Landmark)' : 'Nearby Landmark'}
                </label>
                <input
                  id="loc-landmark"
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g., Opposite Central Park Gate"
                  className="nf-input w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#087F8C] focus:ring-2 focus:ring-[#087F8C]/15"
                />
              </div>
            </div>

            {typeof lat === 'number' && typeof lng === 'number' && (
              <p className="text-xs font-mono text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#087F8C]" aria-hidden="true" />
                <span>Selected coordinates: {lat}, {lng} (generalized on public map)</span>
              </p>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="nf-tactile px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copy.cta.back}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (validateStep(4)) setStep(4);
                }}
                className="nf-tactile px-6 py-2.5 rounded-lg bg-[#087F8C] hover:bg-[#066974] text-white text-sm font-semibold cursor-pointer"
              >
                {copy.cta.next}
              </button>
            </div>
          </section>
        )}

        {/* Stage 4: Duplicate Check, Routing Review & Submit */}
        {step === 4 && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 text-[#087F8C]">
              <FileCheck2 className="w-5 h-5" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#14283F]">
                {language === 'hi' ? 'चरण 5: समीक्षा और जमा करें' : 'Step 5: Review & Submit'}
              </h2>
            </div>

            {duplicateCandidates.length > 0 && !duplicateIgnored && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
                <p className="text-xs font-bold text-amber-950">{copy.report.duplicateWarning}</p>
                <ul className="space-y-2">
                  {duplicateCandidates.map((dup) => (
                    <li key={dup.issueId} className="bg-white border border-amber-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-mono font-semibold text-[#14283F]">{dup.referenceCode}</span>
                        <span className="mx-2 text-slate-400">·</span>
                        <span className="font-medium text-[#14283F]">{dup.subject}</span>
                        <p className="text-slate-500 mt-0.5">{dup.locality} · {dup.reason}</p>
                      </div>
                      <TransitionLink to={`/complaints/${dup.issueId}`} className="font-semibold text-[#087F8C] underline">
                        Confirm existing issue
                      </TransitionLink>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => setDuplicateIgnored(true)}
                  className="text-xs font-semibold text-amber-900 underline cursor-pointer"
                >
                  My issue is distinct — continue reporting separately
                </button>
              </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-y border-slate-100 py-4">
              <div>
                <dt className="text-xs text-slate-500">Category</dt>
                <dd className="font-semibold text-[#14283F]">
                  {language === 'hi' ? activeCategory.nameHi : activeCategory.nameEn}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Location</dt>
                <dd className="font-semibold text-[#14283F]">
                  {[road, locality, ward, city].filter(Boolean).join(', ')}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Subject & Description</dt>
                <dd className="font-semibold text-[#14283F]">{subject}</dd>
                <dd className="text-xs text-slate-600 mt-1 whitespace-pre-line">{description}</dd>
              </div>
            </dl>

            {/* Suggested Routing & Integration Transparency */}
            <div className="bg-[#E5F3F4]/70 border border-[#087F8C]/25 rounded-xl p-4 space-y-2 text-xs">
              <p className="font-bold text-[#14283F]">
                {language === 'hi' ? 'सुझावित विभाग और रूटिंग' : 'Suggested Department Routing'}
              </p>
              <p className="text-sm font-semibold text-[#087F8C]">
                {language === 'hi' ? routingPreview.departmentNameHi : routingPreview.departmentNameEn}
              </p>
              <p className="text-slate-700">
                {language === 'hi' ? routingPreview.explanationHi : routingPreview.explanationEn}
              </p>
              <p className="text-slate-600">
                {language === 'hi' ? urgencyPreview.rationaleHi : urgencyPreview.rationaleEn}
              </p>
              <p className="text-[11px] text-slate-600 pt-1 border-t border-[#087F8C]/15">
                {language === 'hi' ? routingPreview.disclaimerHi : routingPreview.disclaimerEn}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="nf-tactile px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copy.cta.back}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="nf-tactile inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#087F8C] hover:bg-[#066974] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'Submitting...' : copy.cta.submitReport}</span>
              </button>
            </div>
          </section>
        )}
      </div>

      <ImagePreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        src={photoDataUrl ?? null}
        alt="Complaint attachment preview"
        caption="Uploaded Photo Preview (EXIF stripped)"
      />
    </div>
  );
};
