import React from 'react';
import { AlertCircle, CheckCircle2, Clock, FileCheck, Wrench, XCircle } from 'lucide-react';
import { STATUS_METADATA } from '../lib/stateMachine';
import type { ComplaintStatus, LanguageCode } from '../types/civic';

export const StatusLabel: React.FC<{
  status: ComplaintStatus;
  language: LanguageCode;
}> = ({ status, language }) => {
  const meta = STATUS_METADATA[status] ?? STATUS_METADATA.submitted;
  const label = language === 'hi' ? meta.labelHi : meta.labelEn;

  const toneClasses: Record<typeof meta.tone, string> = {
    neutral: 'text-slate-700',
    info: 'text-[#087F8C]',
    warning: 'text-amber-700',
    success: 'text-emerald-700',
    danger: 'text-red-700',
  };

  const Icon =
    meta.tone === 'success'
      ? CheckCircle2
      : meta.tone === 'danger'
        ? status === 'rejected'
          ? XCircle
          : AlertCircle
        : status === 'work_in_progress'
          ? Wrench
          : status === 'verified'
            ? FileCheck
            : Clock;

  return (
    <span
      key={status}
      className={`nf-status-enter inline-flex items-center gap-1.5 text-xs font-semibold transition-colors duration-150 ${toneClasses[meta.tone]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};
