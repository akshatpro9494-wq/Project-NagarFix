import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { TransitionLink, useTransitionNavigate } from '../components/TransitionLink';
import { useCivic } from '../context/CivicContext';
import { CIVIC_CATEGORIES, getCategoryBySlug } from '../lib/categories';
import { getDepartmentById } from '../lib/jabalpur';
import { getActiveSharedTransitionKey } from '../lib/motion';

export const CategoriesPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const { language } = useCivic();
  const [search, setSearch] = useState('');
  const transitionNavigate = useTransitionNavigate();
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const activeSharedKey = getActiveSharedTransitionKey();

  const currentIdx = slug ? CIVIC_CATEGORIES.findIndex((c) => c.slug === slug) : -1;
  const prevCategory =
    currentIdx >= 0
      ? CIVIC_CATEGORIES[(currentIdx - 1 + CIVIC_CATEGORIES.length) % CIVIC_CATEGORIES.length]
      : null;
  const nextCategory =
    currentIdx >= 0 ? CIVIC_CATEGORIES[(currentIdx + 1) % CIVIC_CATEGORIES.length] : null;

  useEffect(() => {
    if (!slug || !prevCategory || !nextCategory) return;
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        transitionNavigate(`/categories/${prevCategory.slug}`);
      } else if (e.key === 'ArrowRight') {
        transitionNavigate(`/categories/${nextCategory.slug}`);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [nextCategory, prevCategory, slug, transitionNavigate]);

  if (slug) {
    const category = getCategoryBySlug(slug);
    if (!category) {
      return (
        <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#14283F]">Category not found</h1>
          <TransitionLink to="/categories" className="text-sm font-semibold text-[#087F8C] hover:underline">
            View all 16 civic categories
          </TransitionLink>
        </div>
      );
    }

    const dept = getDepartmentById(category.defaultDepartmentId);
    const suggestions = language === 'hi' ? category.suggestionsHi : category.suggestionsEn;
    const sharedIconName = activeSharedKey === `cat-${category.slug}` ? `cat-${category.slug}` : undefined;

    return (
      <div
        className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchStartRef.current || !prevCategory || !nextCategory) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchStartRef.current.x;
          const dy = t.clientY - touchStartRef.current.y;
          touchStartRef.current = null;
          if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            if (dx > 0) transitionNavigate(`/categories/${prevCategory.slug}`);
            else transitionNavigate(`/categories/${nextCategory.slug}`);
          }
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <TransitionLink to="/categories" className="hover:text-[#087F8C]">
              {language === 'hi' ? 'श्रेणियां' : 'Categories'}
            </TransitionLink>
            <span>/</span>
            <span className="text-[#14283F] font-medium">
              {language === 'hi' ? category.nameHi : category.nameEn}
            </span>
          </div>

          {prevCategory && nextCategory && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => transitionNavigate(`/categories/${prevCategory.slug}`)}
                aria-label={`Previous category: ${language === 'hi' ? prevCategory.nameHi : prevCategory.nameEn}`}
                className="nf-tactile inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white text-[#14283F] hover:bg-slate-50 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{language === 'hi' ? 'पिछली' : 'Prev'}</span>
              </button>
              <button
                type="button"
                onClick={() => transitionNavigate(`/categories/${nextCategory.slug}`)}
                aria-label={`Next category: ${language === 'hi' ? nextCategory.nameHi : nextCategory.nameEn}`}
                className="nf-tactile inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white text-[#14283F] hover:bg-slate-50 cursor-pointer"
              >
                <span>{language === 'hi' ? 'अगली' : 'Next'}</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <div
          key={category.slug}
          className="nf-enter bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div
                style={sharedIconName ? { viewTransitionName: sharedIconName } : undefined}
                className="w-12 h-12 rounded-xl bg-[#E5F3F4] text-[#087F8C] flex items-center justify-center shrink-0"
              >
                <CategoryIcon name={category.iconName} className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#14283F]">
                  {language === 'hi' ? category.nameHi : category.nameEn}
                </h1>
                <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                  {language === 'hi' ? category.shortDescHi : category.shortDescEn}
                </p>
              </div>
            </div>

            <TransitionLink
              to={`/report/${category.slug}`}
              className="nf-tactile inline-flex items-center gap-2 rounded-lg bg-[#087F8C] hover:bg-[#066974] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap"
            >
              <span>{language === 'hi' ? 'इस श्रेणी में रिपोर्ट करें' : 'Report in this category'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </TransitionLink>
          </div>

          {category.emergencyFlag && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                {language === 'hi'
                  ? 'यदि लाइव चिंगारी, खुला मेनहोल या ढांचा गिरने का तत्काल खतरा हो, तो कृपया पहले 112 या 1912 पर कॉल करें और फोटो के लिए पास न जाएं।'
                  : 'For live sparks, open manholes, or collapse hazards, call 112 or 1912 immediately and keep a safe distance.'}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-[#14283F]">
                {language === 'hi' ? 'संबंधित उप-श्रेणियां' : 'Covered Subcategories'}
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {category.subcategories.map((sub) => (
                  <li key={sub.id} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                    <span>{language === 'hi' ? sub.labelHi : sub.labelEn}</span>
                    <TransitionLink
                      to={`/report/${category.slug}?sub=${sub.id}`}
                      className="nf-tactile-subtle text-xs font-semibold text-[#087F8C] hover:underline"
                    >
                      {language === 'hi' ? 'चुनें' : 'Select'}
                    </TransitionLink>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-bold text-[#14283F]">
                  {language === 'hi' ? 'प्रभावी रिपोर्टिंग सुझाव' : 'Reporting Tips'}
                </h2>
                <ul className="mt-2 space-y-2 text-xs text-slate-600 list-disc pl-4 leading-relaxed">
                  {suggestions.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1">
                <p className="text-xs font-semibold text-[#14283F]">
                  {language === 'hi' ? 'सुझावित विभाग रूटिंग' : 'Suggested Routing Desk'}
                </p>
                <p className="text-sm font-medium text-[#087F8C]">
                  {language === 'hi' ? dept.nameHi : dept.nameEn}
                </p>
                <p className="text-xs text-slate-500">
                  {language === 'hi'
                    ? 'अंतिम अधिकार क्षेत्र स्थान और वार्ड सत्यापन पर निर्भर करता है।'
                    : 'Subject to ward/jurisdiction verification before assignment.'}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <TransitionLink
              to="/categories"
              className="nf-tactile-subtle inline-flex items-center gap-1.5 text-slate-600 hover:text-[#14283F] font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{language === 'hi' ? 'सभी श्रेणियां' : 'All Categories'}</span>
            </TransitionLink>
            <span className="text-slate-400">
              {currentIdx + 1} / {CIVIC_CATEGORIES.length}
            </span>
          </div>
        </div>
      </div>
    );
  }

  const filtered = CIVIC_CATEGORIES.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.nameEn.toLowerCase().includes(q) ||
      c.nameHi.toLowerCase().includes(q) ||
      c.shortDescEn.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14283F]">
            {language === 'hi' ? 'सभी 16 नागरिक श्रेणियां' : 'All 16 Civic Infrastructure Categories'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {language === 'hi'
              ? 'शिकायत दर्ज करने या रिपोर्टिंग दिशानिर्देश देखने के लिए श्रेणी चुनें।'
              : 'Select any category to inspect routing rules, reporting tips, or start a report.'}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={language === 'hi' ? 'श्रेणी खोजें...' : 'Filter categories...'}
            aria-label="Filter categories"
            className="nf-input w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#087F8C] focus:ring-2 focus:ring-[#087F8C]/15"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filtered.map((cat) => {
          const sharedName = activeSharedKey === `cat-${cat.slug}` ? `cat-${cat.slug}` : undefined;
          return (
            <div
              key={cat.slug}
              className="nf-card-lift bg-white border border-slate-200 hover:border-[#087F8C]/60 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div
                  style={sharedName ? { viewTransitionName: sharedName } : undefined}
                  className="w-10 h-10 rounded-lg bg-[#E5F3F4] text-[#087F8C] flex items-center justify-center"
                >
                  <CategoryIcon name={cat.iconName} className="w-5 h-5" />
                </div>
                <h2 className="text-base font-bold text-[#14283F]">
                  {language === 'hi' ? cat.nameHi : cat.nameEn}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {language === 'hi' ? cat.shortDescHi : cat.shortDescEn}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-semibold">
                <TransitionLink
                  to={`/categories/${cat.slug}`}
                  sharedKey={`cat-${cat.slug}`}
                  className="nf-tactile-subtle text-slate-600 hover:text-[#14283F]"
                >
                  {language === 'hi' ? 'दिशानिर्देश' : 'Guidelines'}
                </TransitionLink>
                <TransitionLink
                  to={`/report/${cat.slug}`}
                  className="nf-tactile-subtle text-[#087F8C] hover:underline"
                >
                  {language === 'hi' ? 'रिपोर्ट करें →' : 'Report →'}
                </TransitionLink>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
