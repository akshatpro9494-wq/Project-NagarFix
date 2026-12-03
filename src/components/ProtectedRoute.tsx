import React from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useCivic } from '../context/CivicContext';

interface ProtectedRouteProps {
  requireRole?: 'citizen' | 'officer' | 'district_admin';
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  requireRole = 'citizen',
  children,
}) => {
  const { mode, firebaseUser, authLoading, isStaff, isDistrictAdmin, language } = useCivic();

  if (mode === 'live' && authLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-sm text-slate-600">
        {language === 'hi' ? 'प्रमाणीकरण सत्यापित हो रहा है...' : 'Verifying authentication session...'}
      </div>
    );
  }

  if (mode === 'live' && !firebaseUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-4">
          <Lock className="w-8 h-8 text-[#087F8C] mx-auto" aria-hidden="true" />
          <h1 className="text-lg font-bold text-[#14283F]">
            {language === 'hi' ? 'साइन इन आवश्यक है' : 'Sign in required'}
          </h1>
          <p className="text-sm text-slate-600">
            {language === 'hi'
              ? 'लाइव नागरिक रिकॉर्ड देखने के लिए कृपया Google खाते से साइन इन करें, या ऊपर डेमो सैंडबॉक्स चुनें।'
              : 'Sign in with your Google account to access protected live records, or switch to Demo Sandbox above to test workflows.'}
          </p>
          <Link
            to="/login"
            className="inline-flex items-center justify-center rounded-lg bg-[#087F8C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#066974]"
          >
            {language === 'hi' ? 'साइन इन पृष्ठ पर जाएं' : 'Go to Sign In'}
          </Link>
        </div>
      </div>
    );
  }

  if (requireRole === 'officer' && !isStaff) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
          <Lock className="w-8 h-8 text-red-700 mx-auto" aria-hidden="true" />
          <h1 className="text-lg font-bold text-[#14283F]">Officer Authorization Required</h1>
          <p className="text-sm text-slate-600">
            Your current account does not hold an active municipal officer or district administrator assignment. Ordinary accounts cannot self-assign staff roles.
          </p>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-[#14283F] hover:bg-slate-50"
          >
            Return to Citizen Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (requireRole === 'district_admin' && !isDistrictAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
          <Lock className="w-8 h-8 text-red-700 mx-auto" aria-hidden="true" />
          <h1 className="text-lg font-bold text-[#14283F]">District Administration Access Required</h1>
          <p className="text-sm text-slate-600">
            This portal is restricted to verified District Administration oversight accounts.
          </p>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-[#14283F] hover:bg-slate-50"
          >
            Return to Citizen Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
