import { CheckCircle2, Info, Mail, Send } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorAlert } from '../../components/common/UI.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { contactService } from '../../services/api.js';

export const ContactPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();

  const [form, setForm] = useState({
    fullName: user ? `${user.firstName} ${user.lastName}` : '',
    email: user?.email || '',
    phone: user?.phone || '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess(false);
    try {
      await contactService.submit({ ...form, language });
      setSuccess(true);
      setForm((f) => ({ ...f, subject: '', message: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl font-extrabold text-brand-navy">{t('contact.title')}</h1>
        <p className="mt-2 text-sm text-slate-600">{t('contact.subtitle')}</p>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-xs font-medium text-brand-navy">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan" />
        <span>{t('contact.sampleCoordsNote')}</span>
      </div>

      <div className="card-surface p-6 sm:p-8">
        {success && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>{t('contact.sentSuccess')}</span>
          </div>
        )}
        {error && <div className="mb-6"><ErrorAlert message={error} /></div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('auth.firstName')} & {t('auth.lastName')}
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('auth.email')}
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('auth.phone')} ({t('common.optional')})
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('contact.subject')}
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              {t('contact.message')}
            </label>
            <textarea
              rows={5}
              required
              minLength={10}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="input-field"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary px-6 py-3">
            <Send className="h-4 w-4" />
            {submitting ? t('common.loading') : t('contact.send')}
          </button>
        </form>

        <div className="mt-8 flex items-center gap-2 border-t border-slate-100 pt-5 text-xs text-slate-500">
          <Mail className="h-4 w-4 text-brand-cyan" />
          <span>contact@yesinternet.demo (placeholder)</span>
        </div>
      </div>
    </div>
  );
};
