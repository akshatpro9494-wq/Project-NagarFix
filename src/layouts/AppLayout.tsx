import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  Compass,
  FilePlus2,
  Home,
  Search,
  UserCircle2,
  ShieldAlert,
  RotateCcw,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useCivicUi, type DemoPersona } from '../context/CivicContext';
import { getCopy } from '../i18n/translations';
import { JABALPUR_DEPARTMENTS } from '../lib/jabalpur';
import { BrandMark } from '../components/BrandMark';
import { OfflineIndicator } from '../components/OfflineIndicator';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { TransitionLink } from '../components/TransitionLink';

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    language,
    setLanguage,
    mode,
    setMode,
    demoPersona,
    setDemoPersona,
    demoOfficerDeptId,
    setDemoOfficerDeptId,
    firebaseUser,
    isStaff,
    isDistrictAdmin,
    unreadCount,
    resetDemo,
    warmFirebaseClient,
  } = useCivicUi();

  const copy = getCopy(language);
  const location = useLocation();

  const isPortalWorkspace =
    location.pathname.startsWith('/officer') || location.pathname.startsWith('/admin');

  const desktopTabs = [
    { key: 'home', to: '/', label: copy.nav.home, match: (p: string) => p === '/' },
    { key: 'explore', to: '/explore', label: copy.nav.explore, match: (p: string) => p.startsWith('/explore') },
    { key: 'track', to: '/track', label: copy.nav.track, match: (p: string) => p.startsWith('/track') },
    {
      key: 'dashboard',
      to: '/dashboard',
      label: `${copy.nav.dashboard}${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
      match: (p: string) => p.startsWith('/dashboard'),
    },
    { key: 'help', to: '/help', label: copy.nav.help, match: (p: string) => p.startsWith('/help') },
  ];

  const activeDesktopKey = desktopTabs.find((t) => t.match(location.pathname))?.key ?? null;
  const desktopNavRef = useRef<HTMLElement | null>(null);
  const desktopLinkRefs = useRef<Map<string, HTMLAnchorElement>>(new Map());
  const [desktopIndicator, setDesktopIndicator] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const syncDesktopBar = () => {
      if (!activeDesktopKey) {
        setDesktopIndicator(null);
        return;
      }
      const el = desktopLinkRefs.current.get(activeDesktopKey);
      if (!el) {
        setDesktopIndicator(null);
        return;
      }
      setDesktopIndicator({ left: el.offsetLeft, width: el.offsetWidth });
    };
    syncDesktopBar();
    if (typeof ResizeObserver === 'undefined' || !desktopNavRef.current) return;
    const ro = new ResizeObserver(syncDesktopBar);
    ro.observe(desktopNavRef.current);
    return () => ro.disconnect();
  }, [activeDesktopKey, language, unreadCount]);

  const mobileTabs = [
    { key: 'home', to: '/', label: copy.nav.home, icon: Home, match: (p: string) => p === '/' },
    { key: 'explore', to: '/explore', label: copy.nav.explore, icon: Compass, match: (p: string) => p.startsWith('/explore') },
    { key: 'report', to: '/report', label: copy.nav.report, icon: FilePlus2, match: (p: string) => p.startsWith('/report'), primary: true },
    { key: 'track', to: '/track', label: copy.nav.track, icon: Search, match: (p: string) => p.startsWith('/track') },
    { key: 'profile', to: '/profile', label: copy.nav.profile, icon: UserCircle2, match: (p: string) => p.startsWith('/profile') || p.startsWith('/settings') },
  ];
  const activeMobileIdx = mobileTabs.findIndex((t) => t.match(location.pathname));

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#14283F]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#14283F] focus:text-white focus:rounded-lg"
      >
        Skip to main content
      </a>

      <OfflineIndicator language={language} />

      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 nf-backdrop-blur backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <TransitionLink
            to="/"
            className="nf-tactile-subtle inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#14283F] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#087F8C] rounded-md"
          >
            <BrandMark className="w-7 h-7 shrink-0" />
            <span>{copy.brandName}</span>
          </TransitionLink>

          {/* Zone 2: 5 concise single-line nav links with GPU-translated active indicator */}
          <nav
            ref={desktopNavRef}
            aria-label="Primary Navigation"
            className="relative hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 h-full"
          >
            {desktopTabs.map((tab) => {
              const active = tab.key === activeDesktopKey;
              return (
                <TransitionLink
                  key={tab.key}
                  to={tab.to}
                  ref={(node) => {
                    if (node) desktopLinkRefs.current.set(tab.key, node);
                    else desktopLinkRefs.current.delete(tab.key);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`nf-tactile-subtle whitespace-nowrap shrink-0 py-1.5 hover:text-[#14283F] ${
                    active ? 'text-[#087F8C] font-semibold' : ''
                  }`}
                >
                  {tab.label}
                </TransitionLink>
              );
            })}
            {desktopIndicator && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-0 bottom-2.5 h-0.5 w-[100px] rounded-full bg-[#087F8C] origin-left"
                style={{
                  transform: `translate3d(${desktopIndicator.left}px, 0, 0) scaleX(${desktopIndicator.width / 100})`,
                  transition: 'transform var(--nf-dur-nav) var(--nf-ease-enter)',
                }}
              />
            )}
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              aria-label={language === 'en' ? 'Switch language to Hindi' : 'Switch language to English'}
              className="nf-tactile px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#14283F] border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {language === 'en' ? 'हिन्दी' : 'English'}
            </button>
            <TransitionLink
              to="/report"
              className="nf-tactile hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#087F8C] hover:bg-[#066974] rounded-lg whitespace-nowrap shrink-0"
            >
              {copy.cta.reportIssue}
            </TransitionLink>
            <TransitionLink
              to="/profile"
              className="nf-tactile inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 shrink-0"
              aria-label={copy.nav.profile}
            >
              <UserCircle2 className="w-5 h-5" aria-hidden="true" />
            </TransitionLink>
          </div>
        </div>
      </header>

      {/* Workspace Mode & Portal Bar (outside Top Bar Contract) */}
      <div className="bg-[#14283F] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-[#F4A340]">
              {mode === 'demo' ? copy.mode.demoLabel : copy.mode.liveLabel}
            </span>
            <span className="text-slate-300 hidden lg:inline">
              {mode === 'demo' ? copy.mode.demoBanner : copy.mode.liveBanner}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Operational Mode Toggle */}
            <div className="inline-flex rounded-md bg-white/10 p-0.5" role="group" aria-label="Operational Mode">
              <button
                type="button"
                onClick={() => setMode('demo')}
                className={`nf-tactile px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  mode === 'demo' ? 'bg-white text-[#14283F]' : 'text-slate-200 hover:text-white'
                }`}
              >
                Demo Sandbox
              </button>
              <button
                type="button"
                onMouseEnter={warmFirebaseClient}
                onFocus={warmFirebaseClient}
                onTouchStart={warmFirebaseClient}
                onClick={() => setMode('live')}
                className={`nf-tactile px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  mode === 'live' ? 'bg-white text-[#14283F]' : 'text-slate-200 hover:text-white'
                }`}
              >
                {firebaseUser ? 'Live Firestore' : 'Live Sign-In'}
              </button>
            </div>

            {/* Simulated Demo Persona Switcher (strictly isolated to demo mode) */}
            {mode === 'demo' && (
              <div className="inline-flex items-center gap-1.5">
                <label htmlFor="demo-persona-select" className="sr-only">
                  Demonstration Persona
                </label>
                <select
                  id="demo-persona-select"
                  value={demoPersona}
                  onChange={(e) => setDemoPersona(e.target.value as DemoPersona)}
                  className="nf-input bg-white/10 border border-white/20 text-white rounded px-2 py-1 text-[11px] font-medium cursor-pointer"
                >
                  <option value="citizen" className="text-[#14283F]">
                    View as: Citizen (Demo)
                  </option>
                  <option value="officer" className="text-[#14283F]">
                    View as: Dept Officer (Demo)
                  </option>
                  <option value="district_admin" className="text-[#14283F]">
                    View as: District Admin (Demo)
                  </option>
                </select>

                {demoPersona === 'officer' && (
                  <select
                    aria-label="Demo Officer Department"
                    value={demoOfficerDeptId}
                    onChange={(e) => setDemoOfficerDeptId(e.target.value)}
                    className="nf-input bg-white/10 border border-white/20 text-white rounded px-2 py-1 text-[11px] font-medium max-w-[160px] cursor-pointer"
                  >
                    {JABALPUR_DEPARTMENTS.map((d) => (
                      <option key={d.id} value={d.id} className="text-[#14283F]">
                        {d.shortCode}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={resetDemo}
                  title="Reset demo sandbox"
                  className="nf-tactile p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                  aria-label="Reset demo sandbox"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Quick Portal Links when authorized */}
            {isStaff && (
              <TransitionLink
                to="/officer"
                className={`nf-tactile px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap ${
                  location.pathname.startsWith('/officer')
                    ? 'bg-[#087F8C] text-white'
                    : 'bg-white/10 text-slate-100 hover:bg-white/20'
                }`}
              >
                {copy.nav.officer}
              </TransitionLink>
            )}
            {isDistrictAdmin && (
              <TransitionLink
                to="/admin"
                className={`nf-tactile px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap ${
                  location.pathname.startsWith('/admin')
                    ? 'bg-[#F4A340] text-[#14283F]'
                    : 'bg-white/10 text-slate-100 hover:bg-white/20'
                }`}
              >
                {copy.nav.admin}
              </TransitionLink>
            )}
            <PWAInstallButton language={language} />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main id="main-content" className="flex-1 pb-20 md:pb-10">
        {children}
      </main>

      {/* Quiet Institutional Footer */}
      {!isPortalWorkspace && (
        <footer className="bg-white border-t border-slate-200 pb-20 md:pb-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-bold text-[#14283F]">
                <BrandMark className="w-6 h-6" />
                <span>{copy.brandName} · {copy.cityContext}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{copy.independentNotice}</p>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-semibold text-[#14283F]">
                {language === 'hi' ? 'नागरिक सेवाएं' : 'Civic Services'}
              </h2>
              <ul className="space-y-1.5 text-xs text-slate-600">
                <li><TransitionLink to="/report" className="hover:text-[#087F8C]">{copy.cta.reportIssue}</TransitionLink></li>
                <li><TransitionLink to="/categories" className="hover:text-[#087F8C]">{copy.home.categoriesTitle}</TransitionLink></li>
                <li><TransitionLink to="/explore" className="hover:text-[#087F8C]">{copy.nav.explore}</TransitionLink></li>
                <li><TransitionLink to="/drafts" className="hover:text-[#087F8C]">{language === 'hi' ? 'ऑफ़लाइन ड्राफ्ट' : 'Offline Drafts'}</TransitionLink></li>
                <li><TransitionLink to="/notifications" className="hover:text-[#087F8C]">{language === 'hi' ? 'सूचनाएं' : 'Notifications'}</TransitionLink></li>
              </ul>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-semibold text-[#14283F]">
                {language === 'hi' ? 'नीति और सहायता' : 'Governance & Policies'}
              </h2>
              <ul className="space-y-1.5 text-xs text-slate-600">
                <li><TransitionLink to="/about" className="hover:text-[#087F8C]">{language === 'hi' ? 'हमारे बारे में' : 'About NagarFix'}</TransitionLink></li>
                <li><TransitionLink to="/privacy" className="hover:text-[#087F8C]">{language === 'hi' ? 'गोपनीयता नीति' : 'Privacy & Data Protection'}</TransitionLink></li>
                <li><TransitionLink to="/terms" className="hover:text-[#087F8C]">{language === 'hi' ? 'उपयोग की शर्तें' : 'Terms of Service'}</TransitionLink></li>
                <li><TransitionLink to="/help" className="hover:text-[#087F8C]">{copy.nav.help}</TransitionLink></li>
                <li className="pt-1 flex items-center gap-1.5 text-amber-800 font-medium">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{language === 'hi' ? 'आपातकाल: 112 / 1912 पर कॉल करें' : 'Emergencies: Call 112 or 1912'}</span>
                </li>
              </ul>
            </div>
          </div>
        </footer>
      )}

      {/* Mobile Bottom Navigation (5 targets >= 44px, safe-area compliant, sliding transform indicator) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 nf-backdrop-blur backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="relative grid grid-cols-5 h-14 items-center">
          {activeMobileIdx >= 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 w-1/5 flex justify-center"
              style={{
                transform: `translate3d(${activeMobileIdx * 100}%, 0, 0)`,
                transition: 'transform var(--nf-dur-nav) var(--nf-ease-enter)',
              }}
            >
              <span className="h-[2.5px] w-8 rounded-b-full bg-[#087F8C]" />
            </div>
          )}

          {mobileTabs.map((tab, idx) => {
            const Icon = tab.icon;
            const active = idx === activeMobileIdx;
            return (
              <TransitionLink
                key={tab.key}
                to={tab.to}
                aria-current={active ? 'page' : undefined}
                className={`nf-tactile min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] ${
                  tab.primary
                    ? active
                      ? 'text-[#14283F] font-semibold'
                      : 'text-[#087F8C] font-semibold'
                    : active
                      ? 'text-[#087F8C] font-semibold'
                      : 'text-slate-600 font-medium'
                }`}
              >
                <Icon
                  className={`w-5 h-5 transition-transform duration-150 ${active ? 'scale-[1.06]' : 'scale-100'}`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </TransitionLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
