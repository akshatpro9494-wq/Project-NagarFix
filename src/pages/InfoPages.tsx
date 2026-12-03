import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { VERIFIED_OFFICIAL_LINKS } from '../lib/jabalpur';

export const HelpPage: React.FC = () => {
  const { language } = useCivic();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#14283F]">
          {language === 'hi' ? 'सहायता और मार्गदर्शन' : 'Help & Civic Reporting Guide'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {language === 'hi'
            ? 'नगरफिक्स का उपयोग करने, शिकायत ट्रैक करने और आपातकालीन संपर्क की जानकारी।'
            : 'Answers on reporting infrastructure issues, tracking status, and emergency guidance in Jabalpur.'}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        <div className="p-5 space-y-1.5">
          <h2 className="text-base font-bold text-[#14283F]">Is NagarFix an official government portal?</h2>
          <p className="text-sm text-slate-600">
            No. NagarFix is an independent civic technology platform. Automated external forwarding to municipal or state grievance APIs remains disabled unless formal institutional authorization is configured. You can export any complaint dossier for manual submission to MP CM Helpline 181.
          </p>
        </div>
        <div className="p-5 space-y-1.5">
          <h2 className="text-base font-bold text-[#14283F]">How do offline drafts work?</h2>
          <p className="text-sm text-slate-600">
            When you click "Save Offline Draft", your complaint details stay in your browser IndexedDB storage. Drafts are never automatically uploaded without your confirmation—visit Offline Drafts once reconnected to review and submit.
          </p>
        </div>
        <div className="p-5 space-y-1.5">
          <h2 className="text-base font-bold text-[#14283F]">What if a repair is marked complete but the issue remains?</h2>
          <p className="text-sm text-slate-600">
            NagarFix separates officer-reported completion from citizen-confirmed closure. On your complaint detail page, click "Reopen Complaint" and explain what remains unresolved.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="text-base font-bold text-[#14283F]">Verified Official Helplines</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {VERIFIED_OFFICIAL_LINKS.map((item) => (
            <a
              key={item.phone}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-slate-200 rounded-lg p-4 hover:border-[#087F8C] transition-colors space-y-1"
            >
              <div className="flex items-center justify-between text-sm font-bold text-[#087F8C]">
                <span>{item.phone}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
              <p className="text-xs font-semibold text-[#14283F]">{item.nameEn}</p>
              <p className="text-[11px] text-slate-600">{item.descEn}</p>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AboutPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-5">
    <h1 className="text-2xl font-bold text-[#14283F]">About NagarFix (Jabalpur)</h1>
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
      <p>
        <strong>Your City. Your Voice. Your Future.</strong> NagarFix is an independent civic infrastructure reporting and resolution-tracking platform built for Jabalpur, Madhya Pradesh.
      </p>
      <p>
        It bridges citizen observations with clear departmental routing explanations, verifiable before/after evidence, and transparent accountability metrics—without impersonating official municipal seals or fabricating government acknowledgements.
      </p>
      <Link to="/report" className="inline-flex px-5 py-2.5 rounded-lg bg-[#087F8C] text-white text-xs font-semibold">
        Report a Civic Issue
      </Link>
    </div>
  </div>
);

export const PrivacyPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-5">
    <div className="flex items-center gap-2 text-[#087F8C]">
      <ShieldCheck className="w-5 h-5" aria-hidden="true" />
      <h1 className="text-2xl font-bold text-[#14283F]">Privacy & Data Protection</h1>
    </div>
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 text-sm text-slate-700 leading-relaxed">
      <p>1. <strong>Minimal Collection:</strong> NagarFix never requests Aadhaar numbers, voter IDs, or your home street address.</p>
      <p>2. <strong>Coordinate Generalization:</strong> Public explorer maps generalize coordinates to ~300m neighborhood grids.</p>
      <p>3. <strong>EXIF Metadata Stripping:</strong> Client-side image compression removes embedded camera & GPS metadata before storage.</p>
      <p>4. <strong>Strict Access Control:</strong> Private complaint documents are enforced via Firestore security rules and restricted to the reporting citizen and authorized department officers.</p>
    </div>
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-5">
    <h1 className="text-2xl font-bold text-[#14283F]">Terms of Service</h1>
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 text-sm text-slate-700 leading-relaxed">
      <p>NagarFix is provided as an independent civic infrastructure tracking utility. It is not an emergency dispatch system—always contact 112 or 1912 for life-safety emergencies.</p>
      <p>Citizens agree not to upload identifiable personal documents, defamatory content, or photographs taken in unsafe proximity to active electrical or structural hazards.</p>
    </div>
  </div>
);

export const NotFoundPage: React.FC = () => (
  <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
    <p className="font-mono text-sm font-bold text-[#087F8C]">404</p>
    <h1 className="text-2xl font-bold text-[#14283F]">Page Not Found</h1>
    <p className="text-sm text-slate-600">
      The NagarFix route you requested does not exist or has moved.
    </p>
    <Link to="/" className="inline-flex px-5 py-2.5 rounded-lg bg-[#087F8C] text-white text-sm font-semibold">
      Return to Home
    </Link>
  </div>
);
