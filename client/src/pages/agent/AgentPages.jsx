import { Calendar, CreditCard, Globe2, Inbox, Plus, Search, Tag, Trash2, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState, ErrorAlert, Modal, Spinner, StatCard, StatusBadge } from '../../components/common/UI.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import {
  adminService,
  bookingService,
  catalogService,
  contactService,
  paymentService,
  userService,
} from '../../services/api.js';
import { formatCurrency, formatDate, getLocalized } from '../../utils/format.js';

export const AgentOverview = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    adminService
      .agentOverview()
      .then(setStats)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <Spinner />;
  if (error || !stats) return <ErrorAlert message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={t('agent.pendingBookings', 'Séjours en attente')}
          value={stats.pendingBookings}
          subtitle={`${stats.pendingHotelReservations || 0} ${t('nav.hotels', 'hôtels')} · ${stats.pendingFlightReservations || 0} ${t('nav.flights', 'vols')}`}
          icon={Calendar}
          accent="bg-amber-50 text-amber-600"
        />
        <StatCard
          title={t('agent.confirmedBookings', 'Séjours confirmés')}
          value={stats.confirmedBookings}
          subtitle={`${stats.completedBookings || 0} ${t('agent.completed', 'terminés')}`}
          icon={Calendar}
          accent="bg-sky-50 text-brand-cyan"
        />
        <StatCard
          title={t('agent.confirmedRevenue', 'Revenus encaissés')}
          value={formatCurrency(stats.confirmedRevenue || 0, 'TND', language)}
          subtitle={`${stats.paidPaymentsCount || 0} ${t('agent.payments', 'paiements')} · TND`}
          icon={CreditCard}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          title={t('agent.activeOffers', 'Offres actives')}
          value={stats.activeOffers}
          subtitle={`${stats.upcomingOffers} ${t('agent.upcoming', 'à venir')} · ${stats.openRequests} ${t('agent.openRequests', 'demandes')}`}
          icon={Tag}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title={t('agent.clients', 'Clients actifs')} value={stats.clientsCount || 0} icon={Users} accent="bg-indigo-50 text-indigo-600" />
        <StatCard title={t('nav.hotels', 'Hôtels actifs')} value={stats.totalHotels || 0} icon={Calendar} accent="bg-rose-50 text-rose-600" />
        <StatCard title={t('nav.flights', 'Vols actifs')} value={stats.totalFlights || 0} icon={Inbox} accent="bg-amber-50 text-amber-600" />
      </div>

      <div className="card-surface overflow-x-auto">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="font-display text-base font-bold text-brand-navy">
            {t('agent.latestBookings', 'Dernières réservations de séjours')}
          </h3>
          <a href="/agent/reservations" className="text-xs font-bold text-brand-cyan hover:underline">
            {t('client.myReservations', 'Mes réservations')} →
          </a>
        </div>
        {(stats.recentBookings || []).length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">{t('common.noResults')}</p>
        ) : (
          <table className="w-full text-start text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 text-start">Ref</th>
                <th className="px-5 py-3 text-start">{t('admin.client', 'Client')}</th>
                <th className="px-5 py-3 text-start">{t('nav.offers')}</th>
                <th className="px-5 py-3 text-start">Total</th>
                <th className="px-5 py-3 text-start">{t('common.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(stats.recentBookings || []).map((b) => (
                <tr key={b._id}>
                  <td className="px-5 py-3 font-mono text-xs font-bold text-brand-navy">{b.bookingRef}</td>
                  <td className="px-5 py-3 text-xs">{b.userId?.firstName} {b.userId?.lastName}</td>
                  <td className="px-5 py-3 text-xs">{getLocalized(b.offerId?.title, language)}</td>
                  <td className="px-5 py-3 text-xs font-bold">{formatCurrency(b.totalPrice, b.currency || 'TND', language)}</td>
                  <td className="px-5 py-3"><StatusBadge status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export const ManageBookingsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [bookings, setBookings] = useState([]);
  const [clients, setClients] = useState([]);
  const [offers, setOffers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [newBooking, setNewBooking] = useState({
    clientUserId: '',
    offerId: '',
    travelers: 1,
    paymentMethod: 'agency_cash',
    specialRequests: '',
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingService.listAll({
        status: statusFilter || undefined,
        search: search || undefined,
        limit: 50,
      });
      setBookings(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const openCreateModal = async () => {
    const [uRes, oRes] = await Promise.all([
      userService.list({ role: 'client', limit: 50 }),
      catalogService.listOffers({ onlyAvailable: 'true', limit: 50 }),
    ]);
    setClients(uRes.data || []);
    setOffers(oRes.data || []);
    setCreateOpen(true);
  };

  const handleStatus = async (id, nextStatus) => {
    try {
      await bookingService.updateStatus(id, { status: nextStatus });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateForClient = async (e) => {
    e.preventDefault();
    try {
      await bookingService.create({
        ...newBooking,
        travelers: Number(newBooking.travelers),
      });
      setCreateOpen(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
              placeholder="Ref, name, email..."
              className="input-field py-2 ps-9 sm:w-64"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field py-2 sm:w-44"
          >
            <option value="">{t('common.all')}</option>
            {['pending', 'confirmed', 'completed', 'rejected', 'cancelled'].map((s) => (
              <option key={s} value={s}>{t(`statuses.${s}`)}</option>
            ))}
          </select>
          <button type="button" onClick={load} className="btn-secondary py-2">
            {t('common.filter')}
          </button>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary py-2">
          <Plus className="h-4 w-4" />
          New Client Booking
        </button>
      </div>

      {error && <ErrorAlert message={error} onRetry={load} />}
      {loading ? (
        <Spinner />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">Ref</th>
                <th className="px-4 py-3 text-start">Client</th>
                <th className="px-4 py-3 text-start">{t('nav.offers')}</th>
                <th className="px-4 py-3 text-start">Pax</th>
                <th className="px-4 py-3 text-start">Total</th>
                <th className="px-4 py-3 text-start">{t('common.status')}</th>
                <th className="px-4 py-3 text-start">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b._id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold text-brand-navy">{b.bookingRef}</td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-semibold">{b.contactInfo?.fullName}</div>
                    <div className="text-slate-500">{b.contactInfo?.email}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">{getLocalized(b.offerId?.title, language)}</td>
                  <td className="px-4 py-3 text-xs">{b.travelers}</td>
                  <td className="px-4 py-3 text-xs font-bold">{formatCurrency(b.totalPrice, b.currency, language)}</td>
                  <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {b.status === 'pending' && (
                        <>
                          <button type="button" onClick={() => handleStatus(b._id, 'confirmed')} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700">
                            Confirm
                          </button>
                          <button type="button" onClick={() => handleStatus(b._id, 'rejected')} className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700">
                            Reject
                          </button>
                        </>
                      )}
                      {b.status === 'confirmed' && (
                        <>
                          <button type="button" onClick={() => handleStatus(b._id, 'completed')} className="rounded-lg bg-brand-cyan px-2.5 py-1 text-[11px] font-bold text-white">
                            Complete
                          </button>
                          <button type="button" onClick={() => handleStatus(b._id, 'cancelled')} className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Booking for Client">
        <form onSubmit={handleCreateForClient} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Client</label>
            <select required className="input-field" value={newBooking.clientUserId} onChange={(e) => setNewBooking({ ...newBooking, clientUserId: e.target.value })}>
              <option value="">Select client...</option>
              {clients.map((c) => (
                <option key={c._id} value={c._id}>{c.firstName} {c.lastName} ({c.email})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Offer</label>
            <select required className="input-field" value={newBooking.offerId} onChange={(e) => setNewBooking({ ...newBooking, offerId: e.target.value })}>
              <option value="">Select offer...</option>
              {offers.map((o) => (
                <option key={o._id} value={o._id}>
                  {getLocalized(o.title, language)} — {o.pricePerPerson} {o.currency} ({o.availableSeats} seats)
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Travelers</label>
              <input type="number" min={1} max={30} className="input-field" value={newBooking.travelers} onChange={(e) => setNewBooking({ ...newBooking, travelers: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Payment Method</label>
              <select className="input-field" value={newBooking.paymentMethod} onChange={(e) => setNewBooking({ ...newBooking, paymentMethod: e.target.value })}>
                <option value="agency_cash">Agency cash</option>
                <option value="bank_transfer">Bank transfer</option>
                <option value="card_simulated">Card (simulated)</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn-primary w-full">{t('common.create')}</button>
        </form>
      </Modal>
    </div>
  );
};

export const ManageClientsPage = () => {
  const { t } = useTranslation();
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await userService.list({ role: 'client', search: search || undefined, limit: 50 });
      setClients(res.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-4">
      <div className="card-surface flex gap-2 p-4">
        <input className="input-field max-w-sm" placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />
        <button type="button" onClick={load} className="btn-secondary">{t('common.search')}</button>
      </div>
      {loading ? <Spinner /> : clients.length === 0 ? <EmptyState icon={Users} title={t('common.noResults')} /> : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 text-start">Name</th>
                <th className="px-5 py-3 text-start">Email</th>
                <th className="px-5 py-3 text-start">Phone</th>
                <th className="px-5 py-3 text-start">Lang</th>
                <th className="px-5 py-3 text-start">{t('common.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clients.map((c) => (
                <tr key={c._id}>
                  <td className="px-5 py-3 font-semibold text-brand-navy">{c.firstName} {c.lastName}</td>
                  <td className="px-5 py-3 text-xs text-slate-600">{c.email}</td>
                  <td className="px-5 py-3 text-xs text-slate-600">{c.phone || '—'}</td>
                  <td className="px-5 py-3 text-xs uppercase">{c.preferredLanguage}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const ManageDestinationsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    nameFr: '', nameEn: '', nameAr: '',
    countryFr: '', countryEn: '', countryAr: '',
    descFr: '', descEn: '', descAr: '',
    region: 'europe',
    coverImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
    latitude: '',
    longitude: '',
    bestSeason: 'year_round',
    isFeatured: false,
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await catalogService.listDestinations({ includeInactive: 'true', limit: 100 });
      setItems(res.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      nameFr: '', nameEn: '', nameAr: '',
      countryFr: '', countryEn: '', countryAr: '',
      descFr: '', descEn: '', descAr: '',
      region: 'europe',
      coverImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
      latitude: '',
      longitude: '',
      bestSeason: 'year_round',
      isFeatured: false,
    });
    setModalOpen(true);
  };

  const openEdit = (d) => {
    setEditing(d);
    setForm({
      nameFr: d.name?.fr || '', nameEn: d.name?.en || '', nameAr: d.name?.ar || '',
      countryFr: d.country?.fr || '', countryEn: d.country?.en || '', countryAr: d.country?.ar || '',
      descFr: d.description?.fr || '', descEn: d.description?.en || '', descAr: d.description?.ar || '',
      region: d.region,
      coverImage: d.coverImage,
      latitude: d.latitude ?? '',
      longitude: d.longitude ?? '',
      bestSeason: d.bestSeason || 'year_round',
      isFeatured: Boolean(d.isFeatured),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      name: { fr: form.nameFr, en: form.nameEn, ar: form.nameAr },
      country: { fr: form.countryFr, en: form.countryEn, ar: form.countryAr },
      description: { fr: form.descFr, en: form.descEn, ar: form.descAr },
      region: form.region,
      coverImage: form.coverImage,
      bestSeason: form.bestSeason,
      isFeatured: form.isFeatured,
    };
    if (form.latitude !== '') payload.latitude = Number(form.latitude);
    if (form.longitude !== '') payload.longitude = Number(form.longitude);
    try {
      if (editing) await catalogService.updateDestination(editing._id, payload);
      else await catalogService.createDestination(payload);
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this destination?')) return;
    try {
      await catalogService.deleteDestination(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Destination
        </button>
      </div>
      {error && <ErrorAlert message={error} />}
      {loading ? <Spinner /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((d) => (
            <div key={d._id} className="card-surface overflow-hidden">
              <img src={d.coverImage} alt={getLocalized(d.name, language)} className="h-36 w-full object-cover" />
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-brand-navy">{getLocalized(d.name, language)}</h3>
                    <p className="text-xs text-slate-500">{getLocalized(d.country, language)} · {t(`regions.${d.region}`)}</p>
                  </div>
                  <Globe2 className="h-4 w-4 text-brand-cyan" />
                </div>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => openEdit(d)} className="btn-secondary flex-1 py-1.5 text-xs">{t('common.edit')}</button>
                  {user?.role === 'admin' && (
                    <button type="button" onClick={() => handleDelete(d._id)} className="rounded-xl border border-red-200 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Destination' : 'New Destination'}>
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <input required placeholder="Name (FR)" className="input-field" value={form.nameFr} onChange={(e) => setForm({ ...form, nameFr: e.target.value })} />
            <input required placeholder="Name (EN)" className="input-field" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
            <input required placeholder="الاسم (AR)" dir="rtl" className="input-field" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <input required placeholder="Country (FR)" className="input-field" value={form.countryFr} onChange={(e) => setForm({ ...form, countryFr: e.target.value })} />
            <input required placeholder="Country (EN)" className="input-field" value={form.countryEn} onChange={(e) => setForm({ ...form, countryEn: e.target.value })} />
            <input required placeholder="البلد (AR)" dir="rtl" className="input-field" value={form.countryAr} onChange={(e) => setForm({ ...form, countryAr: e.target.value })} />
          </div>
          <textarea required placeholder="Description (FR)" rows={2} className="input-field" value={form.descFr} onChange={(e) => setForm({ ...form, descFr: e.target.value })} />
          <textarea required placeholder="Description (EN)" rows={2} className="input-field" value={form.descEn} onChange={(e) => setForm({ ...form, descEn: e.target.value })} />
          <textarea required placeholder="الوصف (AR)" dir="rtl" rows={2} className="input-field" value={form.descAr} onChange={(e) => setForm({ ...form, descAr: e.target.value })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <select className="input-field" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })}>
              {['north_africa', 'europe', 'middle_east', 'asia', 'americas', 'indian_ocean'].map((r) => (
                <option key={r} value={r}>{t(`regions.${r}`)}</option>
              ))}
            </select>
            <select className="input-field" value={form.bestSeason} onChange={(e) => setForm({ ...form, bestSeason: e.target.value })}>
              {['year_round', 'spring', 'summer', 'autumn', 'winter', 'spring_autumn'].map((s) => (
                <option key={s} value={s}>{t(`seasons.${s}`, s)}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input type="number" step="any" placeholder="Latitude (ex: 36.8065)" className="input-field" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} />
            <input type="number" step="any" placeholder="Longitude (ex: 10.1815)" className="input-field" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} />
          </div>
          <input required placeholder="Cover Image HTTPS URL" className="input-field" value={form.coverImage} onChange={(e) => setForm({ ...form, coverImage: e.target.value })} />
          <label className="inline-flex items-center gap-2 text-xs font-semibold">
            <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
            Featured on home page
          </label>
          <button type="submit" className="btn-primary w-full">{t('common.save')}</button>
        </form>
      </Modal>
    </div>
  );
};

export const ManageOffersPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const [offers, setOffers] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    titleFr: '', titleEn: '', titleAr: '',
    summaryFr: '', summaryEn: '', summaryAr: '',
    destinationId: '',
    pricePerPerson: 500,
    durationDays: 5,
    departureDate: '',
    returnDate: '',
    totalSeats: 20,
    availableSeats: 20,
    category: 'package',
    tags: 'culture',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
    isActive: true,
    isFeatured: false,
  });

  const load = async () => {
    setLoading(true);
    try {
      const [oRes, dRes] = await Promise.all([
        catalogService.listOffers({ includeInactive: 'true', limit: 100 }),
        catalogService.listDestinations({ includeInactive: 'true', limit: 100 }),
      ]);
      setOffers(oRes.data || []);
      setDestinations(dRes.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    const dep = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10);
    const ret = new Date(Date.now() + 25 * 86400000).toISOString().slice(0, 10);
    setEditing(null);
    setForm({
      titleFr: '', titleEn: '', titleAr: '',
      summaryFr: '', summaryEn: '', summaryAr: '',
      destinationId: destinations[0]?._id || '',
      pricePerPerson: 500,
      durationDays: 5,
      departureDate: dep,
      returnDate: ret,
      totalSeats: 20,
      availableSeats: 20,
      category: 'package',
      tags: 'culture',
      image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
      isActive: true,
      isFeatured: false,
    });
    setModalOpen(true);
  };

  const openEdit = (o) => {
    setEditing(o);
    setForm({
      titleFr: o.title?.fr || '', titleEn: o.title?.en || '', titleAr: o.title?.ar || '',
      summaryFr: o.summary?.fr || '', summaryEn: o.summary?.en || '', summaryAr: o.summary?.ar || '',
      destinationId: o.destinationId?._id || o.destinationId || '',
      pricePerPerson: o.pricePerPerson,
      durationDays: o.durationDays,
      departureDate: o.departureDate ? new Date(o.departureDate).toISOString().slice(0, 10) : '',
      returnDate: o.returnDate ? new Date(o.returnDate).toISOString().slice(0, 10) : '',
      totalSeats: o.totalSeats,
      availableSeats: o.availableSeats,
      category: o.category,
      tags: (o.tags || []).join(', '),
      image: o.images?.[0] || '',
      isActive: Boolean(o.isActive),
      isFeatured: Boolean(o.isFeatured),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    const parsedTags = form.tags.split(',').map((s) => s.trim()).filter(Boolean);
    const payload = {
      title: { fr: form.titleFr, en: form.titleEn, ar: form.titleAr },
      summary: { fr: form.summaryFr, en: form.summaryEn, ar: form.summaryAr },
      description: { fr: form.summaryFr, en: form.summaryEn, ar: form.summaryAr },
      destinationId: form.destinationId,
      pricePerPerson: Number(form.pricePerPerson),
      durationDays: Number(form.durationDays),
      departureDate: form.departureDate,
      returnDate: form.returnDate,
      totalSeats: Number(form.totalSeats),
      availableSeats: Number(form.availableSeats),
      category: form.category,
      tags: parsedTags,
      images: form.image ? [form.image] : [],
      isActive: form.isActive,
      isFeatured: form.isFeatured,
    };
    try {
      if (editing) await catalogService.updateOffer(editing._id, payload);
      else await catalogService.createOffer(payload);
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this offer?')) return;
    try {
      await catalogService.deleteOffer(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Offer
        </button>
      </div>
      {error && <ErrorAlert message={error} />}
      {loading ? <Spinner /> : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">Offer</th>
                <th className="px-4 py-3 text-start">Destination</th>
                <th className="px-4 py-3 text-start">Price</th>
                <th className="px-4 py-3 text-start">Seats</th>
                <th className="px-4 py-3 text-start">State</th>
                <th className="px-4 py-3 text-start">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {offers.map((o) => (
                <tr key={o._id}>
                  <td className="px-4 py-3 font-semibold text-brand-navy">{getLocalized(o.title, language)}</td>
                  <td className="px-4 py-3 text-xs">{getLocalized(o.destinationId?.name, language)}</td>
                  <td className="px-4 py-3 text-xs font-bold">{formatCurrency(o.pricePerPerson, o.currency, language)}</td>
                  <td className="px-4 py-3 text-xs">{o.availableSeats} / {o.totalSeats}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${o.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {o.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => openEdit(o)} className="btn-secondary px-3 py-1 text-xs">{t('common.edit')}</button>
                      {user?.role === 'admin' && (
                        <button type="button" onClick={() => handleDelete(o._id)} className="rounded-xl border border-red-200 px-2.5 py-1 text-red-600 hover:bg-red-50">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Offer' : 'Create Offer'}>
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <input required placeholder="Title (FR)" className="input-field" value={form.titleFr} onChange={(e) => setForm({ ...form, titleFr: e.target.value })} />
            <input required placeholder="Title (EN)" className="input-field" value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} />
            <input required placeholder="العنوان (AR)" dir="rtl" className="input-field" value={form.titleAr} onChange={(e) => setForm({ ...form, titleAr: e.target.value })} />
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <textarea required placeholder="Summary (FR)" rows={2} className="input-field" value={form.summaryFr} onChange={(e) => setForm({ ...form, summaryFr: e.target.value })} />
            <textarea required placeholder="Summary (EN)" rows={2} className="input-field" value={form.summaryEn} onChange={(e) => setForm({ ...form, summaryEn: e.target.value })} />
            <textarea required placeholder="الملخص (AR)" dir="rtl" rows={2} className="input-field" value={form.summaryAr} onChange={(e) => setForm({ ...form, summaryAr: e.target.value })} />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <select required className="input-field" value={form.destinationId} onChange={(e) => setForm({ ...form, destinationId: e.target.value })}>
              {destinations.map((d) => <option key={d._id} value={d._id}>{getLocalized(d.name, language)}</option>)}
            </select>
            <select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {['package', 'weekend', 'honeymoon', 'family', 'adventure', 'luxury', 'cultural', 'beach'].map((c) => (
                <option key={c} value={c}>{t(`categories.${c}`)}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-2 sm:grid-cols-4">
            <input required type="number" min={1} placeholder="Price" className="input-field" value={form.pricePerPerson} onChange={(e) => setForm({ ...form, pricePerPerson: e.target.value })} />
            <input required type="number" min={1} placeholder="Days" className="input-field" value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: e.target.value })} />
            <input required type="number" min={1} placeholder="Total seats" className="input-field" value={form.totalSeats} onChange={(e) => setForm({ ...form, totalSeats: e.target.value })} />
            <input required type="number" min={0} placeholder="Available" className="input-field" value={form.availableSeats} onChange={(e) => setForm({ ...form, availableSeats: e.target.value })} />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input required type="date" className="input-field" value={form.departureDate} onChange={(e) => setForm({ ...form, departureDate: e.target.value })} />
            <input required type="date" className="input-field" value={form.returnDate} onChange={(e) => setForm({ ...form, returnDate: e.target.value })} />
          </div>
          <input placeholder="Tags (comma-separated: beach, culture, family)" className="input-field" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          <input placeholder="Image HTTPS URL" className="input-field" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
          <div className="flex gap-5 text-xs font-semibold">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Featured</label>
          </div>
          <button type="submit" className="btn-primary w-full">{t('common.save')}</button>
        </form>
      </Modal>
    </div>
  );
};

export const ManagePaymentsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await paymentService.listAll({ limit: 50 });
      setPayments(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (id, status) => {
    try {
      await paymentService.updateStatus(id, { status });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="card-surface overflow-x-auto">
        <table className="w-full text-start text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 text-start">TXN</th>
              <th className="px-4 py-3 text-start">{t('client.booking', 'Réservation')}</th>
              <th className="px-4 py-3 text-start">Client</th>
              <th className="px-4 py-3 text-start">Method</th>
              <th className="px-4 py-3 text-start">Amount</th>
              <th className="px-4 py-3 text-start">{t('common.status')}</th>
              <th className="px-4 py-3 text-start">{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.map((p) => (
              <tr key={p._id}>
                <td className="px-4 py-3 font-mono text-xs">{p.transactionRef}</td>
                <td className="px-4 py-3">
                  <p className="font-mono text-xs font-bold text-brand-navy">{p.reference?.ref || p.bookingId?.bookingRef || '—'}</p>
                  <p className="text-xs text-slate-600">{p.reference?.title || getLocalized(p.bookingId?.offerId?.title, language) || '—'}</p>
                  <p className="text-[10px] uppercase text-slate-400">{p.reference?.type || p.referenceType || 'Booking'}</p>
                </td>
                <td className="px-4 py-3 text-xs">{p.userId?.firstName} {p.userId?.lastName}</td>
                <td className="px-4 py-3 text-xs">{p.method}</td>
                <td className="px-4 py-3 text-xs font-bold">{formatCurrency(p.amount, p.currency || 'TND', language)}</td>
                <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                <td className="px-4 py-3">
                  <div className="flex gap-1.5">
                    {p.status === 'pending' && (
                      <button type="button" onClick={() => updateStatus(p._id, 'paid')} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                        Mark Paid
                      </button>
                    )}
                    {p.status === 'paid' && (
                      <button type="button" onClick={() => updateStatus(p._id, 'refunded')} className="rounded-lg bg-purple-600 px-2.5 py-1 text-[11px] font-bold text-white">
                        Refund
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ManageRequestsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await contactService.list({ limit: 50 });
      setRequests(res.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const setStatus = async (id, status) => {
    await contactService.update(id, { status });
    load();
  };

  if (loading) return <Spinner />;
  if (requests.length === 0) return <EmptyState icon={Inbox} title={t('common.noResults')} />;

  return (
    <div className="space-y-4">
      {requests.map((r) => (
        <div key={r._id} className="card-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-brand-navy">{r.subject}</h3>
                <StatusBadge status={r.status} />
              </div>
              <p className="text-xs text-slate-500">
                {r.fullName} ({r.email}) · {formatDate(r.createdAt, language)}
              </p>
            </div>
            <div className="flex gap-1.5">
              {r.status !== 'in_progress' && (
                <button type="button" onClick={() => setStatus(r._id, 'in_progress')} className="btn-secondary px-3 py-1 text-xs">
                  In Progress
                </button>
              )}
              {r.status !== 'resolved' && (
                <button type="button" onClick={() => setStatus(r._id, 'resolved')} className="btn-primary px-3 py-1 text-xs">
                  Resolve
                </button>
              )}
            </div>
          </div>
          <p className="mt-3 text-sm text-slate-700">{r.message}</p>
        </div>
      ))}
    </div>
  );
};
