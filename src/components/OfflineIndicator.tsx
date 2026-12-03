import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC<{ language?: 'en' | 'hi' }> = ({ language = 'en' }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs font-medium text-amber-900"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
        <WifiOff className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
        <span>
          {language === 'hi'
            ? 'आप अभी ऑफ़लाइन हैं — आप अपने ड्राफ्ट सहेज सकते हैं; ऑनलाइन होने पर ही सबमिशन सर्वर पर पहुंचेगा।'
            : 'Offline Mode — You can save drafts locally; reports will only reach the server after you reconnect and confirm submission.'}
        </span>
      </div>
    </div>
  );
};
