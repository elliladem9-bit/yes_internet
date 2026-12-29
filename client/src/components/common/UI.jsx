import { AlertCircle, Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getStatusClasses } from '../../utils/format.js';

export const Spinner = ({ label }) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-slate-500">
      <Loader2 className="h-8 w-8 animate-spin text-brand-cyan" />
      <span className="text-sm font-medium">{label || t('common.loading')}</span>
    </div>
  );
};

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="card-surface flex flex-col items-center justify-center px-6 py-14 text-center">
    {Icon && (
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-brand-cyan">
        <Icon className="h-6 w-6" />
      </div>
    )}
    <h3 className="text-base font-bold text-brand-navy">{title}</h3>
    {description && <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorAlert = ({ message, onRetry }) => {
  const { t } = useTranslation();
  return (
    <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="flex-1">
        <p className="font-medium">{message || t('common.error')}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 text-xs font-semibold underline hover:text-red-900"
          >
            {t('common.retry')}
          </button>
        )}
      </div>
    </div>
  );
};

export const StatusBadge = ({ status }) => {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusClasses(
        status
      )}`}
    >
      {t(`statuses.${status}`, status)}
    </span>
  );
};

export const Modal = ({ open, onClose, title, children, maxWidth = 'max-w-2xl' }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/50 p-4 backdrop-blur-sm">
      <div className={`card-surface relative max-h-[90vh] w-full ${maxWidth} overflow-y-auto`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <h3 className="text-lg font-bold text-brand-navy">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

export const StatCard = ({ title, value, subtitle, icon: Icon, accent = 'bg-sky-50 text-brand-cyan' }) => (
  <div className="card-surface p-5">
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
        <p className="mt-2 font-display text-2xl font-extrabold text-brand-navy">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  </div>
);

export const LanguageSwitcher = ({ compact = false }) => {
  const { i18n } = useTranslation();
  const current = i18n.language || 'fr';
  const { setLanguage } = useLanguageBridge();

  const langs = [
    { code: 'fr', label: 'FR' },
    { code: 'en', label: 'EN' },
    { code: 'ar', label: 'ع' },
  ];

  return (
    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
      {langs.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => setLanguage(l.code)}
          className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
            current === l.code
              ? 'bg-brand-navy text-white shadow-sm'
              : 'text-slate-600 hover:text-brand-navy'
          } ${compact ? 'px-2 py-0.5' : ''}`}
          aria-label={`Switch language to ${l.code}`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
};

import { useLanguage as useLanguageBridge } from '../../contexts/LanguageContext.jsx';
