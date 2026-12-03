import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { BottomSheetModal } from './BottomSheetModal';

export const PWAInstallButton: React.FC<{ language?: 'en' | 'hi' }> = ({ language = 'en' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="nf-tactile inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#14283F] hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-[#087F8C]" aria-hidden="true" />
        {language === 'hi' ? 'ऐप इंस्टॉल करें' : 'Install App'}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="nf-tactile inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#14283F] hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#087F8C]" aria-hidden="true" />
          {language === 'hi' ? 'होम स्क्रीन पर जोड़ें' : 'Add to Home Screen'}
        </button>

        <BottomSheetModal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title={language === 'hi' ? 'iPhone / iPad पर इंस्टॉल करें' : 'Install NagarFix on iOS'}
          maxWidthClass="md:max-w-sm"
        >
          <p className="text-sm text-slate-600 leading-relaxed">
            {language === 'hi'
              ? '1. Safari टूलबार में Share बटन दबाएं। 2. नीचे स्क्रॉल करें और "Add to Home Screen" चुनें।'
              : '1. Tap the Share button in Safari. 2. Scroll down and tap "Add to Home Screen".'}
          </p>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="nf-tactile mt-4 w-full rounded-lg bg-[#14283F] py-2.5 text-sm font-semibold text-white hover:bg-[#1e3a5a] cursor-pointer"
          >
            {language === 'hi' ? 'बंद करें' : 'Close'}
          </button>
        </BottomSheetModal>
      </>
    );
  }

  return null;
};
