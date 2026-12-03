import React, { useState } from 'react';
import { Lock, Search } from 'lucide-react';
import { StatusLabel } from '../components/StatusLabel';
import { TransitionLink, useTransitionNavigate } from '../components/TransitionLink';
import { useCivic } from '../context/CivicContext';

export const TrackPage: React.FC = () => {
  const { language, mode, firebaseUser, complaints } = useCivic();
  const [refInput, setRefInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const transitionNavigate = useTransitionNavigate();

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleaned = refInput.trim().toUpperCase();
    if (!cleaned) {
      setErrorMsg(
        language === 'hi'
          ? 'कृपया संदर्भ संख्या (जैसे NF-JBP-260101) दर्ज करें।'
          : 'Please enter a NagarFix reference code (e.g., NF-JBP-260101).'
      );
      return;
    }

    if (mode === 'live' && !firebaseUser) {
      setErrorMsg(
        language === 'hi'
          ? 'निजी शिकायत विवरण देखने के लिए कृपया साइन इन करें।'
          : 'Please sign in first to access private complaint tracking records.'
      );
      return;
    }

    const found = complaints.find(
      (c) => c.referenceCode.toUpperCase() === cleaned || c.id.toUpperCase() === cleaned
    );
    if (!found) {
      setErrorMsg(
        language === 'hi'
          ? 'आपके खाते में इस संदर्भ संख्या से कोई शिकायत नहीं मिली।'
          : 'No authorized complaint matching that reference was found for your account.'
      );
      return;
    }
    transitionNavigate(`/complaints/${found.id}`, { sharedKey: `cmp-${found.id}` });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-[#14283F]">
          {language === 'hi' ? 'शिकायत स्थिति ट्रैक करें' : 'Track a Complaint'}
        </h1>
        <p className="text-sm text-slate-600">
          {language === 'hi'
            ? 'केवल अधिकृत नागरिक या संबंधित अधिकारी ही पूर्ण शिकायत विवरण और समयरेखा देख सकते हैं।'
            : 'Private complaint records require an authorized session—unauthenticated reference-number lookups are blocked to protect citizen privacy.'}
        </p>
      </div>

      <form onSubmit={handleLookup} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <label htmlFor="ref-lookup" className="block text-sm font-semibold text-[#14283F]">
          {language === 'hi' ? 'संदर्भ संख्या (Reference Code)' : 'NagarFix Reference Code'}
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="ref-lookup"
              type="text"
              value={refInput}
              onChange={(e) => setRefInput(e.target.value)}
              placeholder="NF-JBP-260101"
              className="nf-input w-full pl-9 pr-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#087F8C] focus:ring-2 focus:ring-[#087F8C]/15"
            />
          </div>
          <button
            type="submit"
            className="nf-tactile px-5 py-2.5 rounded-lg bg-[#087F8C] hover:bg-[#066974] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            {language === 'hi' ? 'स्थिति देखें' : 'Open Record'}
          </button>
        </div>
        {errorMsg && (
          <p role="alert" className="nf-status-enter text-xs text-red-700 font-medium">
            {errorMsg}
          </p>
        )}
      </form>

      {mode === 'live' && !firebaseUser ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#087F8C] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs text-slate-600 space-y-1">
              <p className="font-semibold text-[#14283F]">Sign in required for Live Tracking</p>
              <p>Citizen privacy rules block unauthenticated private complaint lookups.</p>
            </div>
          </div>
          <TransitionLink
            to="/login"
            className="nf-tactile px-4 py-2 rounded-lg bg-[#14283F] text-white text-xs font-semibold whitespace-nowrap"
          >
            Sign in
          </TransitionLink>
        </div>
      ) : (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-[#14283F]">
            {language === 'hi' ? 'आपकी हालिया शिकायतें' : 'Your Accessible Complaints'}
          </h2>
          {complaints.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
              No complaints found in your current session.
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {complaints.slice(0, 8).map((c) => (
                <TransitionLink
                  key={c.id}
                  to={`/complaints/${c.id}`}
                  sharedKey={`cmp-${c.id}`}
                  className="nf-tactile-subtle p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50"
                >
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#087F8C]">{c.referenceCode}</p>
                    <p className="text-sm font-semibold text-[#14283F] mt-0.5">{c.subject}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{c.locality}</p>
                  </div>
                  <StatusLabel status={c.status} language={language} />
                </TransitionLink>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
