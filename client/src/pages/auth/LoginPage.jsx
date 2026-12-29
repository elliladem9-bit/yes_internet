import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../../components/common/BrandLogo.jsx';
import { ErrorAlert } from '../../components/common/UI.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

export const LoginPage = () => {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const user = await login(email, password);
      const target =
        user.role === 'admin' ? '/admin' : user.role === 'agent' ? '/agent' : '/client';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (e, p) => {
    setEmail(e);
    setPassword(p);
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
      <div className="card-surface p-8">
        <div className="mb-6 flex justify-center">
          <BrandLogo />
        </div>
        <h1 className="text-center font-display text-2xl font-extrabold text-brand-navy">
          {t('auth.loginTitle')}
        </h1>
        <p className="mt-1.5 text-center text-sm text-slate-500">{t('auth.loginSubtitle')}</p>

        {error && <div className="mt-5"><ErrorAlert message={error} /></div>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">{t('auth.email')}</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              autoComplete="email"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">{t('auth.password')}</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              autoComplete="current-password"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? t('common.loading') : t('nav.login')}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="font-bold text-brand-cyan hover:underline">
            {t('nav.register')}
          </Link>
        </p>

        {/* Quick demo credential buttons */}
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-brand-amber" />
            {t('auth.demoAccountsTitle')}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Client', email: 'client@yesinternet.demo', pass: 'Client1234!' },
              { label: 'Agent', email: 'agent@yesinternet.demo', pass: 'Agent1234!' },
              { label: 'Admin', email: 'admin@yesinternet.demo', pass: 'Admin1234!' },
            ].map((d) => (
              <button
                key={d.label}
                type="button"
                onClick={() => fillDemo(d.email, d.pass)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-brand-navy transition hover:border-brand-cyan hover:text-brand-cyan"
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
