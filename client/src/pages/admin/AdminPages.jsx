import {
  Bot,
  Building2,
  Calendar,
  CreditCard,
  Globe2,
  Hotel,
  Plane,
  Plus,
  Sparkles,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState, ErrorAlert, Modal, Spinner, StatCard, StatusBadge } from '../../components/common/UI.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { adminService, userService } from '../../services/api.js';
import { formatCurrency, formatDate, getLocalized } from '../../utils/format.js';

const CHART_COLORS = ['#0284C7', '#F59E0B', '#059669', '#64748B', '#DC2626', '#7C3AED'];

const MODULE_LABELS = {
  Booking: { fr: 'Séjours', en: 'Packages', ar: 'باقات' },
  HotelReservation: { fr: 'Hôtels', en: 'Hotels', ar: 'فنادق' },
  FlightReservation: { fr: 'Vols', en: 'Flights', ar: 'رحلات' },
};

export const AdminOverview = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.analytics();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <Spinner />;
  if (error || !data) return <ErrorAlert message={error} onRetry={load} />;

  const { totals } = data;
  const moduleData = Object.entries(data.revenueByModule || {}).map(([key, value]) => ({
    name: MODULE_LABELS[key]?.[language] || key,
    value,
  }));
  const statusData = (data.bookingsByStatus || [])
    .map((b) => ({ ...b, label: t(`statuses.${b.status}`, b.status) }))
    .filter((x) => x.count > 0);

  return (
    <div className="space-y-6">
      {/* Main KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={t('admin.totalRevenue', 'Revenus encaissés')}
          value={formatCurrency(totals.totalRevenue, 'TND', language)}
          subtitle={`${t('admin.pendingRevenue', 'En attente')}: ${formatCurrency(totals.pendingRevenue, 'TND', language)}`}
          icon={CreditCard}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          title={t('admin.totalReservations', 'Réservations totales')}
          value={totals.totalReservations}
          subtitle={`${totals.totalBookings} ${t('nav.offers', 'séjours')} · ${totals.totalHotelReservations} ${t('nav.hotels', 'hôtels')} · ${totals.totalFlightReservations} ${t('nav.flights', 'vols')}`}
          icon={Calendar}
          accent="bg-amber-50 text-amber-600"
        />
        <StatCard
          title={t('admin.totalClients', 'Clients')}
          value={totals.totalClients}
          subtitle={`${totals.totalAgents} ${t('admin.agents', 'agents')} · ${totals.totalUsers} ${t('admin.users', 'comptes')}`}
          icon={Users}
        />
        <StatCard
          title={t('admin.hotelsAndFlights', 'Hôtels & vols')}
          value={`${totals.totalHotels} / ${totals.totalFlights}`}
          subtitle={`${totals.activeHotels} ${t('admin.activeHotels', 'hôtels actifs')} · ${totals.activeFlights} ${t('admin.activeFlights', 'vols actifs')}`}
          icon={Building2}
          accent="bg-indigo-50 text-indigo-600"
        />
      </div>

      {/* Secondary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t('nav.offers', 'Offres / séjours')}
          value={`${totals.totalOffers}`}
          subtitle={`${totals.activeOffers} ${t('admin.activeOffers', 'actives')} · ${totals.totalDestinations} ${t('nav.destinations', 'destinations')}`}
          icon={Tag}
          accent="bg-rose-50 text-rose-600"
        />
        <StatCard
          title={t('admin.reviews', 'Avis clients')}
          value={totals.totalReviews}
          icon={Star}
          accent="bg-amber-50 text-amber-600"
        />
        <StatCard
          title={t('admin.aiConversations', 'Conversations IA')}
          value={totals.totalConversations}
          subtitle={`${totals.totalRecommendations} ${t('nav.recommendations', 'recommandations')}`}
          icon={Bot}
          accent="bg-purple-50 text-purple-600"
        />
        <StatCard
          title={t('admin.openInquiries', 'Demandes en attente')}
          value={totals.openRequests}
          icon={Globe2}
          accent="bg-sky-50 text-brand-cyan"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-brand-navy">
              {t('admin.monthlyRevenue', 'Revenus mensuels encaissés')}
            </h3>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">TND</span>
          </div>
          <div className="h-64">
            {data.monthlyRevenue?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${v}`} />
                  <Tooltip formatter={(value) => formatCurrency(value, 'TND', language)} />
                  <Bar dataKey="revenue" fill="#0284C7" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="flex h-full items-center justify-center text-xs text-slate-400">
                {t('admin.noChartData', 'Aucune donnée de revenus pour le moment.')}
              </p>
            )}
          </div>
        </div>

        <div className="card-surface p-6">
          <h3 className="mb-4 font-display text-base font-bold text-brand-navy">
            {t('admin.revenueByModule', 'Revenus par activité')}
          </h3>
          <div className="grid items-center gap-4 sm:grid-cols-2">
            <div className="h-56">
              {moduleData.some((m) => m.value > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={moduleData.filter((m) => m.value > 0)} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85}>
                      {moduleData.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(value, 'TND', language)} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="flex h-full items-center justify-center text-center text-xs text-slate-400">
                  {t('admin.noChartData', 'Aucune donnée de revenus pour le moment.')}
                </p>
              )}
            </div>
            <div className="space-y-2.5 text-xs">
              {moduleData.map((m, idx) => (
                <div key={m.name} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                  <span className="flex items-center gap-2 font-semibold text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: CHART_COLORS[idx % CHART_COLORS.length] }} />
                    {m.name}
                  </span>
                  <span className="font-bold text-brand-navy">{formatCurrency(m.value, 'TND', language)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card-surface p-6">
          <h3 className="mb-4 font-display text-base font-bold text-brand-navy">
            {t('admin.packagesByStatus', 'Séjours par statut')}
          </h3>
          <div className="h-52">
            {statusData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="count" nameKey="label" cx="50%" cy="50%" outerRadius={75} label />
                  {statusData.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="flex h-full items-center justify-center text-xs text-slate-400">{t('common.noResults')}</p>
            )}
          </div>
        </div>

        <div className="card-surface p-6 lg:col-span-2">
          <h3 className="mb-4 font-display text-base font-bold text-brand-navy">
            {t('admin.topOffers', 'Meilleures offres')}
          </h3>
          {(data.topOffers || []).length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">{t('common.noResults')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 text-start">{t('admin.offer', 'Offre')}</th>
                    <th className="py-2 text-start">{t('admin.bookingsCount', 'Rés.')}</th>
                    <th className="py-2 text-start">{t('admin.travelers', 'Voyageurs')}</th>
                    <th className="py-2 text-end">{t('admin.volume', 'Volume TND')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data.topOffers || []).map((o) => (
                    <tr key={o._id}>
                      <td className="py-2.5 pe-3 font-semibold text-brand-navy">{getLocalized(o.title, language)}</td>
                      <td className="py-2.5">{o.bookings}</td>
                      <td className="py-2.5">{o.travelers}</td>
                      <td className="py-2.5 text-end font-bold text-brand-navy">
                        {formatCurrency(o.revenue, 'TND', language)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Recent reservations */}
      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="font-display text-base font-bold text-brand-navy">
            {t('admin.recentReservations', 'Réservations récentes (tous modules)')}
          </h3>
          <TrendingUp className="h-4 w-4 text-brand-cyan" />
        </div>
        {(data.recentReservations || []).length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">{t('common.noResults')}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-start text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 text-start">{t('client.booking', 'Réf.')}</th>
                  <th className="px-5 py-3 text-start">{t('admin.type', 'Type')}</th>
                  <th className="px-5 py-3 text-start">{t('admin.client', 'Client')}</th>
                  <th className="px-5 py-3 text-start">{t('admin.detail', 'Détail')}</th>
                  <th className="px-5 py-3 text-start">{t('client.amount', 'Montant')}</th>
                  <th className="px-5 py-3 text-start">{t('common.status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data.recentReservations || []).map((r) => {
                  const TypeIcon = r.type === 'FlightReservation' ? Plane : r.type === 'HotelReservation' ? Hotel : Sparkles;
                  return (
                    <tr key={`${r.type}-${r.id}`} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <p className="font-mono text-xs font-bold text-brand-cyan">{r.ref}</p>
                        <p className="text-[10px] text-slate-400">{formatDate(r.createdAt, language)}</p>
                      </td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          <TypeIcon className="h-3 w-3" />
                          {MODULE_LABELS[r.type]?.[language] || r.type}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs">
                        <p className="font-semibold text-slate-700">{r.user?.firstName} {r.user?.lastName}</p>
                        <p className="text-slate-400">{r.user?.email}</p>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">{r.label}</td>
                      <td className="px-5 py-3 text-xs font-bold text-brand-navy">
                        {formatCurrency(r.totalPrice, r.currency || 'TND', language)}
                      </td>
                      <td className="px-5 py-3"><StatusBadge status={r.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export const ManageUsersPage = () => {
  const { t } = useTranslation();
  const { user: currentAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
    role: 'agent',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await userService.list({ role: roleFilter || undefined, limit: 100 });
      setUsers(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [roleFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await userService.create(form);
      setModalOpen(false);
      setForm({ firstName: '', lastName: '', email: '', password: '', phone: '', role: 'agent' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleActive = async (u) => {
    try {
      await userService.update(u._id, { isActive: !u.isActive });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const changeRole = async (u, role) => {
    try {
      await userService.update(u._id, { role });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('admin.deleteUserConfirm', 'Supprimer définitivement cet utilisateur ?'))) return;
    try {
      await userService.delete(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
        <select className="input-field max-w-xs" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">{t('common.all')} — {t('admin.roles', 'Rôles')}</option>
          <option value="client">Client</option>
          <option value="agent">Agent</option>
          <option value="admin">Admin</option>
        </select>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" />
          {t('admin.createUser', 'Créer un compte')}
        </button>
      </div>

      {error && <ErrorAlert message={error} />}
      {loading ? <Spinner /> : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('auth.firstName')} / {t('auth.lastName')}</th>
                <th className="px-4 py-3 text-start">Email</th>
                <th className="px-4 py-3 text-start">{t('admin.role', 'Rôle')}</th>
                <th className="px-4 py-3 text-start">{t('common.status')}</th>
                <th className="px-4 py-3 text-start">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isSelf = String(u._id) === String(currentAdmin?._id);
                return (
                  <tr key={u._id}>
                    <td className="px-4 py-3 font-semibold text-brand-navy">{u.firstName} {u.lastName}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <select
                        disabled={isSelf}
                        value={u.role}
                        onChange={(e) => changeRole(u, e.target.value)}
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold"
                      >
                        <option value="client">Client</option>
                        <option value="agent">Agent</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => toggleActive(u)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {u.isActive ? t('manage.active', 'Actif') : t('manage.disabled', 'Désactivé')}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => handleDelete(u._id)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={t('admin.createUser', 'Créer un compte')}>
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder={t('auth.firstName')} className="input-field" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            <input required placeholder={t('auth.lastName')} className="input-field" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>
          <input required type="email" placeholder="Email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input required type="password" minLength={8} placeholder="Mot de passe (8+ caractères)" className="input-field" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder={t('auth.phone')} className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <select className="input-field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="agent">Agent</option>
              <option value="admin">Admin</option>
              <option value="client">Client</option>
            </select>
          </div>
          <button type="submit" className="btn-primary w-full">{t('common.create')}</button>
        </form>
      </Modal>
    </div>
  );
};

export const AuditAIPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [conversations, setConversations] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [tab, setTab] = useState('chats');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminService.conversations({ limit: 30 }),
      adminService.recommendations({ limit: 30 }),
    ])
      .then(([c, r]) => {
        setConversations(c.data || []);
        setRecommendations(r.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setTab('chats')} className={tab === 'chats' ? 'btn-primary py-2' : 'btn-secondary py-2'}>
          <Bot className="h-4 w-4" />
          {t('admin.chatLogs', 'Conversations IA')} ({conversations.length})
        </button>
        <button type="button" onClick={() => setTab('recs')} className={tab === 'recs' ? 'btn-primary py-2' : 'btn-secondary py-2'}>
          <Sparkles className="h-4 w-4" />
          {t('admin.recLogs', 'Recommandations IA')} ({recommendations.length})
        </button>
      </div>

      {tab === 'chats' ? (
        conversations.length === 0 ? (
          <EmptyState icon={Bot} title={t('common.noResults')} />
        ) : (
          <div className="space-y-3">
            {conversations.map((c) => (
              <div key={c._id} className="card-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-brand-navy">{c.title}</span>
                  <span className="text-slate-500">
                    {c.userId ? `${c.userId.firstName} ${c.userId.lastName}` : t('admin.anonymousGuest', 'Invité')} · {String(c.language || 'fr').toUpperCase()} · {formatDate(c.lastMessageAt, language)}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 whitespace-pre-line text-xs text-slate-600">
                  {c.messages?.[c.messages.length - 1]?.content}
                </p>
              </div>
            ))}
          </div>
        )
      ) : (
        recommendations.length === 0 ? (
          <EmptyState icon={Sparkles} title={t('common.noResults')} />
        ) : (
          <div className="space-y-3">
            {recommendations.map((r) => (
              <div key={r._id} className="card-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-brand-navy">
                    {t('recommender.budget', 'Budget')}: {formatCurrency(r.criteria?.budget, r.currency || 'TND', language)} · {t('recommender.travelers', 'Voyageurs')}: {r.criteria?.travelers} · {r.meta?.provider || 'rules'}
                  </span>
                  <span className="text-slate-500">{formatDate(r.createdAt, language)}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-xs text-slate-600">{r.explanation}</p>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
};
