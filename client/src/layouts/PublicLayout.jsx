import {
  Bot,
  Building2,
  CheckCircle2,
  Compass,
  Globe2,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Phone,
  Plane,
  ShieldCheck,
  Sparkles,
  Tag,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ChatWidget } from '../components/ai/ChatWidget.jsx';
import { BrandLogo } from '../components/common/BrandLogo.jsx';
import { LanguageSwitcher } from '../components/common/UI.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

export const PublicLayout = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'agent' ? '/agent' : '/client';

  const navItems = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/hotels', label: t('nav.hotels', 'Hôtels') },
    { to: '/flights', label: t('nav.flights', 'Vols') },
    { to: '/destinations', label: t('nav.destinations') },
    { to: '/offers', label: t('nav.offers') },
    { to: '/recommendations', label: t('nav.recommendations') },
    { to: '/about', label: t('nav.about') },
    { to: '/contact', label: t('nav.contact') },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-brand-surface">
      {/* Demo disclaimer banner */}
      <div className="bg-brand-navy px-4 py-1.5 text-center text-[11px] font-medium text-sky-100">
        {t('brand.demoBanner')}
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-0.5 xl:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-semibold transition ${
                    isActive
                      ? 'bg-sky-50 text-brand-cyan'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-brand-navy'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 xl:flex">
            <LanguageSwitcher />
            {user ? (
              <div className="flex items-center gap-2">
                <Link to={dashboardPath} className="btn-primary whitespace-nowrap py-2">
                  <User className="h-4 w-4" />
                  <span>{t('nav.dashboard')}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-secondary p-2"
                  title={t('nav.logout')}
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn-secondary whitespace-nowrap py-2">
                  {t('nav.login')}
                </Link>
                <Link to="/register" className="btn-primary whitespace-nowrap py-2">
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile controls */}
          <div className="flex items-center gap-2 xl:hidden">
            <LanguageSwitcher compact />
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="rounded-xl border border-slate-200 p-2 text-brand-navy"
              aria-label="Toggle menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="max-h-[calc(100vh-6rem)] overflow-y-auto border-t border-slate-100 bg-white px-4 pb-5 pt-3 xl:hidden">
            <nav className="grid gap-1 sm:grid-cols-2">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      isActive ? 'bg-sky-50 text-brand-cyan' : 'text-slate-700'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
              {user ? (
                <>
                  <Link
                    to={dashboardPath}
                    onClick={() => setMenuOpen(false)}
                    className="btn-primary w-full"
                  >
                    {t('nav.dashboard')} ({user.firstName})
                  </Link>
                  <button type="button" onClick={handleLogout} className="btn-secondary w-full">
                    {t('nav.logout')}
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary w-full">
                    {t('nav.login')}
                  </Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary w-full">
                    {t('nav.register')}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="mt-16 bg-brand-navy text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <BrandLogo dark />
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
                {t(
                  'footer.tagline',
                  'Agence de voyage digitale : hôtels réels, vols, séjours et accompagnement IA, avec des tarifs affichés en dinars tunisiens.'
                )}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-sky-100">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> {t('footer.badgeSecure', 'Paiement sécurisé')}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-sky-100">
                  <Globe2 className="h-3.5 w-3.5 text-brand-sky" /> FR · EN · AR
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-sky-100">
                  {t('footer.currencyBadge', 'Devise : TND (DT)')}
                </span>
              </div>
            </div>

            <div className="lg:col-span-2">
              <h4 className="mb-3 text-sm font-bold text-white">{t('footer.explore', 'Explorer')}</h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link to="/hotels" className="inline-flex items-center gap-2 hover:text-brand-sky">
                    <Building2 className="h-3.5 w-3.5" /> {t('nav.hotels', 'Hôtels')}
                  </Link>
                </li>
                <li>
                  <Link to="/flights" className="inline-flex items-center gap-2 hover:text-brand-sky">
                    <Plane className="h-3.5 w-3.5" /> {t('nav.flights', 'Vols')}
                  </Link>
                </li>
                <li>
                  <Link to="/destinations" className="inline-flex items-center gap-2 hover:text-brand-sky">
                    <Compass className="h-3.5 w-3.5" /> {t('nav.destinations')}
                  </Link>
                </li>
                <li>
                  <Link to="/offers" className="inline-flex items-center gap-2 hover:text-brand-sky">
                    <Tag className="h-3.5 w-3.5" /> {t('nav.offers')}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h4 className="mb-3 text-sm font-bold text-white">{t('footer.services', 'Services')}</h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <Link to="/recommendations" className="inline-flex items-center gap-2 hover:text-brand-sky">
                    <Sparkles className="h-3.5 w-3.5" /> {t('nav.recommendations')}
                  </Link>
                </li>
                <li>
                  <Link to="/client/conversations" className="inline-flex items-center gap-2 hover:text-brand-sky">
                    <Bot className="h-3.5 w-3.5" /> {t('footer.assistant', 'Assistant voyage IA')}
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="inline-flex items-center gap-2 hover:text-brand-sky">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {t('nav.about')}
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="inline-flex items-center gap-2 hover:text-brand-sky">
                    <Mail className="h-3.5 w-3.5" /> {t('nav.contact')}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h4 className="mb-3 text-sm font-bold text-white">{t('footer.agency', 'Agence YES INTERNET')}</h4>
              <ul className="space-y-3 text-sm">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-sky" />
                  <span>{t('footer.address', 'Tunis, Tunisie — agence 100 % digitale')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-sky" />
                  <span>{t('footer.phoneNote', 'Demandes via le formulaire de contact en ligne')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-sky" />
                  <span>{t('footer.emailNote', 'Réponse par un conseiller depuis votre espace client')}</span>
                </li>
              </ul>
              <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
                {t('contact.sampleCoordsNote')}
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-slate-400 sm:flex-row">
            <p>
              © {new Date().getFullYear()} YES INTERNET – {t('brand.tagline')}. {t('footer.rights', 'Tous droits réservés.')}
            </p>
            <p className="text-center sm:text-end">
              {t('footer.demoNotice', 'Démonstration : vols en mode démo, données stockées dans MongoDB, tarifs en TND.')}
            </p>
          </div>
        </div>
      </footer>

      <ChatWidget />
    </div>
  );
};
