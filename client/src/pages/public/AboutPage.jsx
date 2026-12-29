import { Bot, Database, Globe2, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export const AboutPage = () => {
  const { t } = useTranslation();

  const pillars = [
    { icon: Globe2, title: 'FR / EN / AR (RTL)', desc: t('home.trust2Desc') },
    { icon: Database, title: 'MongoDB + Atomic Bookings', desc: t('home.trust1Desc') },
    { icon: Bot, title: 'Hybrid Grounded AI', desc: t('home.trust3Desc') },
    { icon: ShieldCheck, title: 'JWT + bcrypt + RBAC', desc: 'Admin · Agent · Client' },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card-surface overflow-hidden">
        <div className="bg-gradient-to-br from-brand-navy to-brand-cyan p-8 text-white sm:p-12">
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{t('about.title')}</h1>
          <p className="mt-3 max-w-2xl text-base text-sky-100">{t('about.subtitle')}</p>
        </div>
        <div className="space-y-6 p-8 sm:p-10">
          <p className="text-sm leading-relaxed text-slate-700 sm:text-base">{t('about.body1')}</p>
          <p className="text-sm leading-relaxed text-slate-700 sm:text-base">{t('about.body2')}</p>

          <div className="grid gap-4 pt-4 sm:grid-cols-2">
            {pillars.map((p) => (
              <div key={p.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <p.icon className="h-6 w-6 text-brand-cyan" />
                <h3 className="mt-3 font-display text-base font-bold text-brand-navy">{p.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{p.desc}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-4">
            <Link to="/offers" className="btn-primary">{t('nav.offers')}</Link>
            <Link to="/contact" className="btn-secondary">{t('nav.contact')}</Link>
          </div>
        </div>
      </div>
    </div>
  );
};
