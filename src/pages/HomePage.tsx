import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, MapPin, ShieldCheck } from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { ImagePreviewModal } from '../components/ImagePreviewModal';
import { StatusLabel } from '../components/StatusLabel';
import { TransitionLink } from '../components/TransitionLink';
import { useCivic } from '../context/CivicContext';
import { getCopy } from '../i18n/translations';
import { CIVIC_CATEGORIES, getCategoryBySlug } from '../lib/categories';
import { VERIFIED_OFFICIAL_LINKS, getDepartmentById } from '../lib/jabalpur';
import { getActiveSharedTransitionKey } from '../lib/motion';

export const HomePage: React.FC = () => {
  const { language, mode, publicIssues } = useCivic();
  const copy = getCopy(language);
  const [previewImg, setPreviewImg] = useState<{ src: string; alt: string; caption: string } | null>(null);
  const activeSharedKey = getActiveSharedTransitionKey();

  const approvedIssues = publicIssues.filter((i) => i.moderationState === 'approved');
  const totalCount = approvedIssues.length;
  const resolvedCount = approvedIssues.filter((i) => i.status === 'resolved').length;
  const awaitingCount = approvedIssues.filter((i) =>
    ['resolution_submitted', 'awaiting_citizen_confirmation'].includes(i.status)
  ).length;
  const activeCount = totalCount - resolvedCount;

  const recentIssues = approvedIssues.slice(0, 4);

  return (
    <div className="space-y-14">
      {/* Hero Section: Asymmetric Split with Balanced Stretch */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <p className="text-xs font-semibold tracking-wide text-[#087F8C] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.home.kicker} · {copy.cityContext}</span>
            </p>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#14283F] leading-[1.12] [text-wrap:balance]">
              {copy.slogan}
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              {copy.home.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <TransitionLink
                to="/report"
                className="nf-tactile inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#087F8C] hover:bg-[#066974] text-white text-sm font-semibold whitespace-nowrap"
              >
                <span>{copy.cta.reportIssue}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </TransitionLink>
              <TransitionLink
                to="/track"
                className="nf-tactile inline-flex items-center justify-center px-5 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#14283F] text-sm font-semibold whitespace-nowrap"
              >
                {copy.cta.trackComplaint}
              </TransitionLink>
            </div>

            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100 leading-relaxed">
              {copy.independentNotice}
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src="/src/assets/images/hero_jabalpur_civic_1796287739126.jpg"
                alt="Sunlit modern urban avenue in Jabalpur with paved lanes, LED streetlights, and pedestrian walkways"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#14283F]/85 via-[#14283F]/40 to-transparent p-5 text-white">
                <p className="text-xs font-medium text-[#F4A340]">
                  {language === 'hi' ? 'पारदर्शी शहरी बुनियादी ढांचा ट्रैकिंग' : 'Transparent Civic Accountability'}
                </p>
                <p className="text-sm font-semibold mt-0.5">
                  {language === 'hi'
                    ? 'सड़कें · जल आपूर्ति · स्ट्रीट लाइट · स्वच्छता · जल निकासी'
                    : 'Roads · Water Supply · Streetlights · Sanitation · Drainage'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column City Accountability KPI Strip (Computed strictly from active records) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="stats-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 id="stats-heading" className="text-lg font-bold text-[#14283F]">
            {copy.home.statsTitle}
          </h2>
          <p className="text-xs text-slate-500">
            {mode === 'demo'
              ? language === 'hi'
                ? 'प्रदर्शित आंकड़े: सिम्युलेटेड डेमो सैंडबॉक्स (काल्पनिक रिकॉर्ड)'
                : 'Source: Simulated Demonstration Dataset (fictional records)'
              : language === 'hi'
                ? 'स्रोत: लाइव सत्यापित सार्वजनिक सारांश'
                : 'Source: Live Verified Public Summaries'}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              {language === 'hi' ? 'कुल सार्वजनिक समस्याएं' : 'Public Issues Logged'}
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#14283F] tabular-nums">{totalCount}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              {language === 'hi' ? 'सक्रिय / प्रक्रियाधीन' : 'Active / In Progress'}
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#087F8C] tabular-nums">{activeCount}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              {language === 'hi' ? 'नागरिक पुष्टि प्रतीक्षित' : 'Awaiting Confirmation'}
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-amber-700 tabular-nums">{awaitingCount}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              {language === 'hi' ? 'नागरिक पुष्ट समाधान' : 'Citizen-Confirmed Resolved'}
            </p>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums">{resolvedCount}</p>
          </div>
        </div>
      </section>

      {/* 16 Civic Categories Directory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="categories-heading">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 id="categories-heading" className="text-xl sm:text-2xl font-bold text-[#14283F]">
              {copy.home.categoriesTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">{copy.home.categoriesSubtitle}</p>
          </div>
          <TransitionLink
            to="/categories"
            className="nf-tactile-subtle text-sm font-semibold text-[#087F8C] hover:underline whitespace-nowrap"
          >
            {language === 'hi' ? 'सभी श्रेणियां देखें →' : 'View all 16 categories →'}
          </TransitionLink>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {CIVIC_CATEGORIES.map((cat) => (
            <TransitionLink
              key={cat.slug}
              to={`/report/${cat.slug}`}
              sharedKey={`cat-${cat.slug}`}
              className="nf-card-lift group bg-white border border-slate-200 hover:border-[#087F8C] rounded-xl p-4 flex items-start gap-3.5"
            >
              <div className="w-10 h-10 rounded-lg bg-[#E5F3F4] text-[#087F8C] flex items-center justify-center shrink-0 group-hover:bg-[#087F8C] group-hover:text-white transition-colors duration-150">
                <CategoryIcon name={cat.iconName} className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#14283F] group-hover:text-[#087F8C] transition-colors duration-150">
                  {language === 'hi' ? cat.nameHi : cat.nameEn}
                </h3>
                <p className="mt-1 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                  {language === 'hi' ? cat.shortDescHi : cat.shortDescEn}
                </p>
              </div>
            </TransitionLink>
          ))}
        </div>
      </section>

      {/* Moderated Recent Civic Activity */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="recent-heading">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 id="recent-heading" className="text-xl sm:text-2xl font-bold text-[#14283F]">
              {copy.home.recentTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">{copy.home.recentSubtitle}</p>
          </div>
          <TransitionLink
            to="/explore"
            className="nf-tactile-subtle text-sm font-semibold text-[#087F8C] hover:underline whitespace-nowrap"
          >
            {copy.cta.exploreIssues} →
          </TransitionLink>
        </div>

        {recentIssues.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
            {copy.common.empty}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentIssues.map((issue) => {
              const cat = getCategoryBySlug(issue.categorySlug);
              const dept = getDepartmentById(issue.departmentId);
              const sharedName = activeSharedKey === `cmp-${issue.id}` ? `cmp-${issue.id}` : undefined;
              return (
                <article
                  key={issue.id}
                  style={sharedName ? { viewTransitionName: sharedName } : undefined}
                  className="nf-card-lift bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono font-medium text-[#14283F]">{issue.referenceCode}</span>
                      <StatusLabel status={issue.status} language={language} />
                    </div>

                    <h3 className="text-base font-bold text-[#14283F] leading-snug">
                      <TransitionLink
                        to={`/complaints/${issue.id}`}
                        sharedKey={`cmp-${issue.id}`}
                        className="hover:text-[#087F8C]"
                      >
                        {issue.subject}
                      </TransitionLink>
                    </h3>

                    <p className="text-xs text-slate-600">
                      {language === 'hi' ? cat?.nameHi : cat?.nameEn} · {issue.locality}
                      {issue.ward ? ` (${issue.ward})` : ''} · {dept.shortCode}
                    </p>
                  </div>

                  {(issue.beforePhotoUrl || issue.afterPhotoUrl) && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {issue.beforePhotoUrl && (
                        <figure className="space-y-1">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImg({
                                src: issue.beforePhotoUrl!,
                                alt: `Before repair for ${issue.subject}`,
                                caption: `${issue.referenceCode} · ${language === 'hi' ? 'पूर्व स्थिति' : 'Before Repair'}`,
                              })
                            }
                            className="nf-tactile w-full block rounded-lg overflow-hidden border border-slate-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#087F8C]"
                          >
                            <img
                              src={issue.beforePhotoUrl}
                              alt={`Before repair for ${issue.subject}`}
                              className="w-full h-24 object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </button>
                          <figcaption className="text-[11px] text-slate-500">
                            {language === 'hi' ? 'पूर्व स्थिति' : 'Before'}
                          </figcaption>
                        </figure>
                      )}
                      {issue.afterPhotoUrl && (
                        <figure className="space-y-1">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImg({
                                src: issue.afterPhotoUrl!,
                                alt: `After repair for ${issue.subject}`,
                                caption: `${issue.referenceCode} · ${language === 'hi' ? 'सुधार प्रमाण' : 'After Completion'}`,
                              })
                            }
                            className="nf-tactile w-full block rounded-lg overflow-hidden border border-slate-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#087F8C]"
                          >
                            <img
                              src={issue.afterPhotoUrl}
                              alt={`After repair for ${issue.subject}`}
                              className="w-full h-24 object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </button>
                          <figcaption className="text-[11px] text-emerald-700 font-medium">
                            {language === 'hi' ? 'सुधार प्रमाण' : 'After'}
                          </figcaption>
                        </figure>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                    <span className="tabular-nums">
                      {issue.confirmationCount}{' '}
                      {language === 'hi' ? 'नागरिक पुष्टि' : 'local confirmations'}
                    </span>
                    <TransitionLink
                      to={`/complaints/${issue.id}`}
                      sharedKey={`cmp-${issue.id}`}
                      className="nf-tactile-subtle font-semibold text-[#087F8C] hover:underline"
                    >
                      {language === 'hi' ? 'विवरण देखें' : 'Inspect timeline'}
                    </TransitionLink>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Accountability Mechanism + Official Helpline Channels */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#087F8C]">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#14283F]">{copy.home.howItWorksTitle}</h2>
          </div>

          <ol className="space-y-3 text-sm text-slate-700">
            <li className="flex gap-3">
              <span className="font-mono font-semibold text-[#087F8C]">01.</span>
              <span>
                {language === 'hi'
                  ? 'श्रेणी चुनें, मैनुअल/GPS/मानचित्र से स्थान दें, और ऑफ़लाइन ड्राफ्ट या तुरंत पंजीकरण करें।'
                  : 'Submit an infrastructure report in under 60 seconds using manual locality entry, GPS, or an interactive map pin—or save an offline draft.'}
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono font-semibold text-[#087F8C]">02.</span>
              <span>
                {language === 'hi'
                  ? 'रूटिंग इंजन वार्ड और विभाग के आधार पर संभावित अधिकारी डेस्क का सुझाव देता है; संदिग्ध सीमा वाले मामले सत्यापन कतार में जाते हैं।'
                  : 'Jurisdiction-aware routing suggests the municipal or utility wing, placing uncertain boundaries into a verification queue rather than guessing.'}
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono font-semibold text-[#087F8C]">03.</span>
              <span>
                {language === 'hi'
                  ? 'अधिकारी द्वारा समाधान प्रमाण अपलोड करने के बाद भी अंतिम पुष्टि नागरिक के हाथ में रहती है; असंतुष्ट होने पर पुनः खोल सकते हैं।'
                  : 'Officer-reported completion is separated from citizen-confirmed closure—you inspect the before/after evidence and confirm or reopen.'}
              </span>
            </li>
          </ol>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#14283F]">{copy.home.officialLinksTitle}</h2>
          <ul className="divide-y divide-slate-100">
            {VERIFIED_OFFICIAL_LINKS.map((item) => (
              <li key={item.phone} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#14283F]">
                    {language === 'hi' ? item.nameHi : item.nameEn}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {language === 'hi' ? item.descHi : item.descEn}
                  </p>
                </div>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nf-tactile-subtle inline-flex items-center gap-1 text-xs font-semibold text-[#087F8C] hover:underline shrink-0"
                >
                  <span>{item.phone}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#087F8C] shrink-0" aria-hidden="true" />
            <span>
              {language === 'hi'
                ? 'नागरिक रिकॉर्ड से निजी जानकारी और सटीक GPS निर्देशांक सार्वजनिक नक्शे से हटा दिए जाते हैं।'
                : 'Citizen PII and exact private coordinates are redacted from public feeds.'}
            </span>
          </p>
        </div>
      </section>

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
