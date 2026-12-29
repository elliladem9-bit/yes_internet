import {
  Bot,
  Building2,
  Calendar,
  CalendarCheck,
  CreditCard,
  Heart,
  MapPin,
  MessageSquare,
  Plane,
  Printer,
  Sparkles,
  Star,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { SmartImage } from '../../components/common/SmartImage.jsx';
import { EmptyState, ErrorAlert, Spinner, StatCard, StatusBadge } from '../../components/common/UI.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import {
  aiService,
  authService,
  bookingService,
  favoriteService,
  flightReservationService,
  hotelReservationService,
  paymentService,
} from '../../services/api.js';
import {
  cabinClassLabel,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatDuration,
  formatTime,
  getLocalized,
} from '../../utils/format.js';

const METHOD_LABELS = {
  card_simulated: 'Carte bancaire (simulée)',
  bank_transfer: 'Virement bancaire',
  agency_cash: 'Espèces en agence',
};

const PAYMENT_METHOD_LABELS = {
  card_simulated: { fr: 'Carte bancaire (simulée)', en: 'Card (simulated)', ar: 'بطاقة بنكية (محاكاة)' },
  bank_transfer: { fr: 'Virement bancaire', en: 'Bank transfer', ar: 'تحويل بنكي' },
  agency_cash: { fr: 'Espèces en agence', en: 'Cash at agency', ar: 'نقداً بالوكالة' },
};

const methodLabel = (method, language) =>
  PAYMENT_METHOD_LABELS[method]?.[language] || PAYMENT_METHOD_LABELS[method]?.fr || METHOD_LABELS[method] || method;

export const ClientOverview = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const [data, setData] = useState({
    bookings: [],
    hotelReservations: [],
    flightReservations: [],
    payments: [],
    favorites: [],
    recs: [],
    chats: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      bookingService.my({ limit: 5 }).catch(() => ({ data: [] })),
      hotelReservationService.my({ limit: 5 }).catch(() => ({ data: [] })),
      flightReservationService.my({ limit: 5 }).catch(() => ({ data: [] })),
      paymentService.my({ limit: 5 }).catch(() => ({ data: [] })),
      favoriteService.list().catch(() => []),
      aiService.myRecommendations().catch(() => []),
      aiService.myConversations().catch(() => []),
    ])
      .then(([b, hr, fr, p, fav, r, c]) => {
        setData({
          bookings: b.data || [],
          hotelReservations: hr.data || [],
          flightReservations: fr.data || [],
          payments: p.data || [],
          favorites: fav || [],
          recs: r || [],
          chats: c || [],
        });
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  const totalReservations =
    data.bookings.length + data.hotelReservations.length + data.flightReservations.length;
  const confirmedCount = [
    ...data.bookings,
    ...data.hotelReservations,
    ...data.flightReservations,
  ].filter((b) => b.status === 'confirmed').length;
  const paidTotal = data.payments
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const recent = [
    ...data.hotelReservations.map((r) => ({
      id: r._id,
      kind: 'hotel',
      ref: r.reservationRef,
      title: r.hotelId ? getLocalized(r.hotelId.name, language) : t('nav.hotels', 'Hôtels'),
      date: r.checkIn,
      total: r.totalPrice,
      currency: r.currency || 'TND',
      status: r.status,
      createdAt: r.createdAt,
    })),
    ...data.flightReservations.map((r) => ({
      id: r._id,
      kind: 'flight',
      ref: r.reservationRef,
      title: r.flightId
        ? `${r.flightId.originCode} → ${r.flightId.destinationCode}`
        : t('nav.flights', 'Vols'),
      date: r.flightId?.departureTime,
      total: r.totalPrice,
      currency: r.currency || 'TND',
      status: r.status,
      createdAt: r.createdAt,
    })),
    ...data.bookings.map((b) => ({
      id: b._id,
      kind: 'booking',
      ref: b.bookingRef,
      title: getLocalized(b.offerId?.title, language),
      date: b.requestedDepartureDate,
      total: b.totalPrice,
      currency: b.currency || 'TND',
      status: b.status,
      createdAt: b.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 6);

  const kindIcon = { hotel: Building2, flight: Plane, booking: Sparkles };
  const kindLabel = {
    hotel: t('nav.hotels', 'Hôtels'),
    flight: t('nav.flights', 'Vols'),
    booking: t('nav.offers'),
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-navy via-brand-navyLight to-brand-cyan p-6 text-white shadow-soft sm:p-8">
        <div className="absolute -end-10 -top-10 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="relative">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-amber">
            {t('client.welcome', 'Bienvenue dans votre espace voyage')}
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-extrabold sm:text-3xl">
            {user?.firstName} {user?.lastName}
          </h2>
          <p className="mt-1.5 max-w-xl text-sm text-sky-100">
            {t('client.overviewSub', 'Retrouvez vos réservations d’hôtels, vos vols, vos favoris et vos factures au même endroit. Tous les montants sont en dinars tunisiens (TND).')}
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link to="/hotels" className="btn-amber py-2">
              <Building2 className="h-4 w-4" /> {t('nav.hotels', 'Hôtels')}
            </Link>
            <Link to="/flights" className="btn-amber py-2">
              <Plane className="h-4 w-4" /> {t('nav.flights', 'Vols')}
            </Link>
            <Link
              to="/recommendations"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
            >
              <Sparkles className="h-4 w-4" />
              {t('nav.recommendations')}
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t('client.totalReservations', 'Réservations')}
          value={totalReservations}
          subtitle={`${confirmedCount} ${t('statuses.confirmed', 'Confirmées')}`}
          icon={Calendar}
        />
        <StatCard
          title={t('client.totalPaid', 'Total payé')}
          value={formatCurrency(paidTotal, 'TND', language)}
          icon={CreditCard}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          title={t('client.favorites', 'Favoris')}
          value={data.favorites.length}
          icon={Heart}
          accent="bg-rose-50 text-rose-500"
        />
        <StatCard
          title={t('nav.recommendations')}
          value={data.recs.length}
          icon={Sparkles}
          accent="bg-amber-50 text-amber-600"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link to="/client/reservations" className="card-surface flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-soft">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-brand-cyan"><CalendarCheck className="h-5 w-5" /></span>
          <span>
            <span className="block text-sm font-bold text-brand-navy">{t('client.myReservations', 'Mes réservations')}</span>
            <span className="text-xs text-slate-500">{t('client.myReservationsSub', 'Hôtels & vols')}</span>
          </span>
        </Link>
        <Link to="/client/bookings" className="card-surface flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-soft">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600"><Sparkles className="h-5 w-5" /></span>
          <span>
            <span className="block text-sm font-bold text-brand-navy">{t('client.myBookings', 'Mes séjours')}</span>
            <span className="text-xs text-slate-500">{t('nav.offers')}</span>
          </span>
        </Link>
        <Link to="/client/payments" className="card-surface flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-soft">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><CreditCard className="h-5 w-5" /></span>
          <span>
            <span className="block text-sm font-bold text-brand-navy">{t('client.myInvoices', 'Mes factures')}</span>
            <span className="text-xs text-slate-500">{t('client.paymentsSub', 'Paiements en TND')}</span>
          </span>
        </Link>
      </div>

      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="font-display text-base font-bold text-brand-navy">
            {t('client.recentReservations', 'Réservations récentes')}
          </h3>
          <Link to="/client/reservations" className="text-xs font-bold text-brand-cyan hover:underline">
            {t('common.viewAll')}
          </Link>
        </div>
        {recent.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {t('client.noReservationsYet', 'Aucune réservation pour le moment. Explorez nos hôtels et vols pour commencer.')}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recent.map((item) => {
              const Icon = kindIcon[item.kind];
              return (
                <div key={`${item.kind}-${item.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-brand-navy">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-brand-cyan">{item.ref}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{kindLabel[item.kind]}</span>
                      </p>
                      <p className="truncate font-semibold text-brand-navy">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.date ? formatDate(item.date, language) : '—'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-brand-navy">
                      {formatCurrency(item.total, item.currency || 'TND', language)}
                    </span>
                    <StatusBadge status={item.status} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const MyBookingsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingService.my({ limit: 50 });
      setBookings(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm(t('client.cancelConfirm', 'Annuler cette réservation et libérer les places disponibles ?'))) return;
    setBusyId(id);
    try {
      await bookingService.cancel(id, { cancelReason: t('client.cancelReason', 'Annulé par le client') });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handlePayNow = async (bookingId) => {
    setBusyId(bookingId);
    try {
      await paymentService.simulate({ bookingId, method: 'card_simulated' });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} onRetry={load} />}
      {bookings.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title={t('common.noResults')}
          action={<Link to="/offers" className="btn-primary">{t('nav.offers')}</Link>}
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b._id} className="card-surface flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-brand-cyan">{b.bookingRef}</span>
                  <StatusBadge status={b.status} />
                  {b.latestPayment && <StatusBadge status={b.latestPayment.status} />}
                </div>
                <h3 className="font-display text-base font-bold text-brand-navy">
                  {getLocalized(b.offerId?.title, language)}
                </h3>
                <p className="text-xs text-slate-500">
                  {t('common.departure')}: {formatDate(b.requestedDepartureDate, language)} ·{' '}
                  {b.travelers} {t('offerDetail.travelers').toLowerCase()} ·{' '}
                  <strong className="text-brand-navy">{formatCurrency(b.totalPrice, b.currency || 'TND', language)}</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {b.status === 'pending' && b.latestPayment?.status !== 'paid' && (
                  <button
                    type="button"
                    disabled={busyId === b._id}
                    onClick={() => handlePayNow(b._id)}
                    className="btn-primary py-2 text-xs"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    {t('client.payNow', 'Payer maintenant')}
                  </button>
                )}
                {['pending', 'confirmed'].includes(b.status) && (
                  <button
                    type="button"
                    disabled={busyId === b._id}
                    onClick={() => handleCancel(b._id)}
                    className="btn-danger py-2 text-xs"
                  >
                    {t('common.cancel')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const ReservationCard = ({ kind, reservation, onCancel, onPay, busy, t, language }) => {
  const payment = reservation.latestPayment;
  const canCancel = ['pending', 'confirmed'].includes(reservation.status);
  const canPay = reservation.status !== 'cancelled' && reservation.status !== 'rejected' && payment?.status !== 'paid';

  if (kind === 'hotel') {
    const hotel = reservation.hotelId;
    const hotelName = hotel ? getLocalized(hotel.name, language) : t('nav.hotels', 'Hôtel');
    const roomName = getLocalized(reservation.roomId?.name, language) || '';
    return (
      <div className="card-surface overflow-hidden">
        <div className="flex flex-col gap-4 p-5 sm:flex-row">
          <SmartImage
            src={hotel?.coverImage || hotel?.images?.[0]?.url}
            alt={hotelName}
            className="h-32 w-full shrink-0 rounded-xl object-cover sm:w-44"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-brand-cyan">
                <Building2 className="h-3 w-3" /> {t('nav.hotels', 'Hôtel')}
              </span>
              <span className="font-mono text-xs font-bold text-brand-cyan">{reservation.reservationRef}</span>
              <StatusBadge status={reservation.status} />
              {payment && <StatusBadge status={payment.status} />}
            </div>
            <h3 className="mt-1.5 font-display text-base font-bold text-brand-navy">{hotelName}</h3>
            {roomName && <p className="text-xs text-slate-600">{roomName}</p>}
            {hotel?.address && (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3 w-3" /> {hotel.address}
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
              <span>{t('hotels.checkIn', 'Arrivée')}: <strong>{formatDate(reservation.checkIn, language)}</strong></span>
              <span>{t('hotels.checkOut', 'Départ')}: <strong>{formatDate(reservation.checkOut, language)}</strong></span>
              <span>{reservation.nights} {t('hotels.nights', 'nuit(s)')}</span>
              <span>{reservation.guests} {t('hotels.guestsShort', 'pers.')}</span>
              <span>{reservation.rooms} {t('hotels.roomsLabel', 'ch.')}</span>
            </div>
            <p className="mt-2 text-sm font-extrabold text-brand-navy">
              {formatCurrency(reservation.totalPrice, reservation.currency || 'TND', language)}
              <span className="ms-2 text-[11px] font-medium text-slate-500">
                ({formatCurrency(reservation.pricePerNight, reservation.currency || 'TND', language)} / {t('hotels.night', 'nuit')})
              </span>
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:w-40">
            {hotel?.slug && (
              <Link to={`/hotels/${hotel.slug}`} className="btn-secondary justify-center py-2 text-xs">
                {t('client.viewHotel', 'Voir l’hôtel')}
              </Link>
            )}
            {canPay && (
              <button type="button" disabled={busy} onClick={() => onPay('HotelReservation', reservation._id)} className="btn-primary justify-center py-2 text-xs">
                <CreditCard className="h-3.5 w-3.5" /> {t('client.payNow', 'Payer maintenant')}
              </button>
            )}
            {canCancel && (
              <button type="button" disabled={busy} onClick={() => onCancel('hotel', reservation._id)} className="btn-danger justify-center py-2 text-xs">
                {t('common.cancel')}
              </button>
            )}
          </div>
        </div>
        {reservation.specialRequests && (
          <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-2.5 text-xs text-slate-600">
            <strong>{t('hotels.specialRequests', 'Demandes spéciales')} :</strong> {reservation.specialRequests}
          </div>
        )}
      </div>
    );
  }

  const f = reservation.flightId || {};
  const airline = f.airlineId?.name || f.airlineId?.iataCode || '—';
  return (
    <div className="card-surface p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-600">
              <Plane className="h-3 w-3" /> {t('nav.flights', 'Vol')}
            </span>
            <span className="font-mono text-xs font-bold text-brand-cyan">{reservation.reservationRef}</span>
            <StatusBadge status={reservation.status} />
            {payment && <StatusBadge status={payment.status} />}
            {f.isDemo && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                {t('common.demoBadge', 'Démo')}
              </span>
            )}
          </div>
          <h3 className="mt-2 font-display text-lg font-extrabold text-brand-navy">
            {f.originCode || '—'} → {f.destinationCode || '—'}
          </h3>
          <p className="text-xs text-slate-600">
            {airline} {f.flightNumber || ''} · {cabinClassLabel(reservation.cabinClass || f.cabinClass, t)}
          </p>
          {f.departureTime && (
            <p className="mt-1.5 text-xs text-slate-600">
              {formatDate(f.departureTime, language)} · {formatTime(f.departureTime, language)} →{' '}
              {formatTime(f.arrivalTime, language)}
              {f.durationMinutes ? ` · ${formatDuration(f.durationMinutes)}` : ''}
            </p>
          )}
          <p className="mt-1.5 text-xs text-slate-600">
            {reservation.passengers} {t('flights.passengers', 'passager(s)')}
            {reservation.passengerNames?.length ? ` — ${reservation.passengerNames.join(', ')}` : ''}
          </p>
          {reservation.contactInfo?.fullName && (
            <p className="mt-1 text-[11px] text-slate-500">
              {reservation.contactInfo.fullName} · {reservation.contactInfo.email}
            </p>
          )}
          <p className="mt-2 text-sm font-extrabold text-brand-navy">
            {formatCurrency(reservation.totalPrice, reservation.currency || 'TND', language)}
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:w-40">
          {canPay && (
            <button type="button" disabled={busy} onClick={() => onPay('FlightReservation', reservation._id)} className="btn-primary justify-center py-2 text-xs">
              <CreditCard className="h-3.5 w-3.5" /> {t('client.payNow', 'Payer maintenant')}
            </button>
          )}
          {canCancel && (
            <button type="button" disabled={busy} onClick={() => onCancel('flight', reservation._id)} className="btn-danger justify-center py-2 text-xs">
              {t('common.cancel')}
            </button>
          )}
          <Link to="/flights" className="btn-secondary justify-center py-2 text-xs">
            {t('client.rebook', 'Re-réserver')}
          </Link>
        </div>
      </div>
    </div>
  );
};

export const MyReservationsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [hotelRes, setHotelRes] = useState([]);
  const [flightRes, setFlightRes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [h, f] = await Promise.all([
        hotelReservationService.my({ limit: 50 }),
        flightReservationService.my({ limit: 50 }),
      ]);
      setHotelRes(h.data || []);
      setFlightRes(f.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async (kind, id) => {
    if (!window.confirm(t('client.cancelConfirmReservation', 'Annuler cette réservation ? Selon les conditions, la disponibilité sera restituée.'))) return;
    setBusy(true);
    try {
      const payload = { cancelReason: t('client.cancelReason', 'Annulé par le client') };
      if (kind === 'hotel') await hotelReservationService.cancel(id, payload);
      else await flightReservationService.cancel(id, payload);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePay = async (referenceType, referenceId) => {
    setBusy(true);
    try {
      await paymentService.simulate({ referenceType, referenceId, method: 'card_simulated' });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const items = useMemo(() => {
    const merged = [
      ...hotelRes.map((r) => ({ kind: 'hotel', id: r._id, createdAt: r.createdAt, data: r })),
      ...flightRes.map((r) => ({ kind: 'flight', id: r._id, createdAt: r.createdAt, data: r })),
    ];
    merged.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (tab === 'hotel') return merged.filter((i) => i.kind === 'hotel');
    if (tab === 'flight') return merged.filter((i) => i.kind === 'flight');
    return merged;
  }, [hotelRes, flightRes, tab]);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          {[
            { id: 'all', label: `${t('common.all', 'Tout')} (${hotelRes.length + flightRes.length})` },
            { id: 'hotel', label: `${t('nav.hotels', 'Hôtels')} (${hotelRes.length})` },
            { id: 'flight', label: `${t('nav.flights', 'Vols')} (${flightRes.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                tab === item.id ? 'bg-brand-navy text-white' : 'text-slate-600 hover:text-brand-navy'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Link to="/hotels" className="btn-secondary py-2 text-xs"><Building2 className="h-3.5 w-3.5" /> {t('nav.hotels', 'Hôtels')}</Link>
          <Link to="/flights" className="btn-secondary py-2 text-xs"><Plane className="h-3.5 w-3.5" /> {t('nav.flights', 'Vols')}</Link>
        </div>
      </div>

      {error && <ErrorAlert message={error} onRetry={load} />}

      <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-medium text-brand-navy">
        {t('client.reservationPolicyNote', 'Annulation possible tant que la réservation est en attente ou confirmée : les chambres et sièges sont automatiquement remis en disponibilité. Paiement en TND.')}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={t('client.noReservations', 'Aucune réservation dans cette catégorie')}
          action={<Link to="/hotels" className="btn-primary">{t('client.exploreHotels', 'Découvrir les hôtels')}</Link>}
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <ReservationCard
              key={`${item.kind}-${item.id}`}
              kind={item.kind}
              reservation={item.data}
              onCancel={handleCancel}
              onPay={handlePay}
              busy={busy}
              t={t}
              language={language}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const MyPaymentsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await paymentService.my({ limit: 100, language });
      setPayments(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  if (loading) return <Spinner />;

  const paidTotal = payments.filter((p) => p.status === 'paid').reduce((s, p) => s + Number(p.amount || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-brand-navy">{t('client.invoicesTitle', 'Factures & paiements')}</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {t('client.invoicesSub', 'Historique complet de vos paiements en dinars tunisiens.')}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs">
          <span className="text-slate-500">{t('client.totalPaid', 'Total payé')} : </span>
          <strong className="text-brand-navy">{formatCurrency(paidTotal, 'TND', language)}</strong>
        </div>
      </div>

      {error && <ErrorAlert message={error} onRetry={load} />}

      <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-medium text-brand-navy">
        {t('common.simulatedPaymentNote')}
      </div>

      {payments.length === 0 ? (
        <EmptyState icon={CreditCard} title={t('client.noInvoices', 'Aucune facture pour le moment')} />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full min-w-[760px] text-start text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 text-start">{t('client.transactionRef', 'Réf. transaction')}</th>
                <th className="px-5 py-3 text-start">{t('client.booking', 'Réservation')}</th>
                <th className="px-5 py-3 text-start">{t('client.method', 'Moyen')}</th>
                <th className="px-5 py-3 text-start">{t('client.amount', 'Montant')}</th>
                <th className="px-5 py-3 text-start">{t('common.status')}</th>
                <th className="px-5 py-3 text-start">{t('client.date', 'Date')}</th>
                <th className="px-5 py-3 text-end">{t('client.invoice', 'Facture')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p._id} className="align-top hover:bg-slate-50/60">
                  <td className="px-5 py-3 font-mono text-xs text-slate-700">{p.transactionRef}</td>
                  <td className="px-5 py-3">
                    <p className="font-mono text-xs font-bold text-brand-navy">{p.reference?.ref || p.bookingId?.bookingRef || '—'}</p>
                    <p className="text-xs text-slate-600">{p.reference?.title || getLocalized(p.bookingId?.offerId?.title, language) || '—'}</p>
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">
                      {p.reference?.type || (p.referenceType || 'Booking')}
                    </p>
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-600">{methodLabel(p.method, language)}</td>
                  <td className="px-5 py-3 font-bold text-brand-navy">
                    {formatCurrency(p.amount, p.currency || 'TND', language)}
                  </td>
                  <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-5 py-3 text-xs text-slate-500">
                    {formatDate(p.paidAt || p.createdAt, language)}
                  </td>
                  <td className="px-5 py-3 text-end">
                    <button
                      type="button"
                      onClick={() => setExpanded(p)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-brand-cyan hover:text-brand-cyan"
                      title={t('client.viewInvoice', 'Voir la facture')}
                    >
                      <Printer className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {expanded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/50 p-4" onClick={() => setExpanded(null)}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-brand-cyan">YES INTERNET</p>
                <h3 className="font-display text-lg font-extrabold text-brand-navy">{t('client.invoiceTitle', 'Reçu / Facture')}</h3>
                <p className="text-xs text-slate-500">{expanded.transactionRef}</p>
              </div>
              <StatusBadge status={expanded.status} />
            </div>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">{t('client.booking', 'Réservation')}</dt>
                <dd className="text-end font-semibold text-brand-navy">
                  {expanded.reference?.ref || expanded.bookingId?.bookingRef || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">{t('client.service', 'Prestation')}</dt>
                <dd className="text-end text-brand-navy">
                  {expanded.reference?.title || getLocalized(expanded.bookingId?.offerId?.title, language) || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">{t('client.method', 'Moyen')}</dt>
                <dd className="text-end text-brand-navy">{methodLabel(expanded.method, language)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">{t('client.date', 'Date')}</dt>
                <dd className="text-end text-brand-navy">{formatDateTime(expanded.paidAt || expanded.createdAt, language)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-slate-100 pt-3">
                <dt className="font-bold text-brand-navy">{t('client.amount', 'Montant')}</dt>
                <dd className="font-display text-lg font-extrabold text-brand-navy">
                  {formatCurrency(expanded.amount, expanded.currency || 'TND', language)}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-[11px] text-slate-400">
              {t('client.invoiceNote', 'Document généré par la plateforme de démonstration YES INTERNET. Devise : TND.')}
            </p>
            <div className="mt-5 flex justify-end gap-2 print:hidden">
              <button type="button" onClick={() => window.print()} className="btn-primary py-2 text-xs">
                <Printer className="h-3.5 w-3.5" /> {t('client.print', 'Imprimer')}
              </button>
              <button type="button" onClick={() => setExpanded(null)} className="btn-secondary py-2 text-xs">
                {t('common.close', 'Fermer')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const MyFavoritesPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setFavorites(await favoriteService.list());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (fav) => {
    setRemoving(fav._id);
    try {
      await favoriteService.removeById(fav._id);
      setFavorites((prev) => prev.filter((f) => f._id !== fav._id));
    } catch (err) {
      setError(err.message);
    } finally {
      setRemoving(null);
    }
  };

  if (loading) return <Spinner />;

  const itemInfo = (fav) => {
    const item = fav.item || {};
    if (fav.itemType === 'hotel') {
      return {
        title: getLocalized(item.name, language),
        subtitle: `${item.starRating || ''}★ · ${item.address || ''}`,
        image: item.coverImage || item.images?.[0]?.url,
        href: `/hotels/${item.slug || item._id}`,
        price: item.pricePerNight ? `${formatCurrency(item.pricePerNight, item.currency || 'TND', language)} / ${t('hotels.night', 'nuit')}` : null,
        typeLabel: t('nav.hotels', 'Hôtel'),
      };
    }
    if (fav.itemType === 'destination') {
      return {
        title: getLocalized(item.name, language),
        subtitle: getLocalized(item.country, language),
        image: item.coverImage,
        href: `/destinations/${item.slug || item._id}`,
        price: null,
        typeLabel: t('nav.destinations', 'Destination'),
      };
    }
    if (fav.itemType === 'offer') {
      return {
        title: getLocalized(item.title, language),
        subtitle: getLocalized(item.destinationId?.name, language),
        image: item.image || item.destinationId?.coverImage,
        href: `/offers/${item.slug || item._id}`,
        price: item.price ? formatCurrency(item.price, item.currency || 'TND', language) : null,
        typeLabel: t('nav.offers', 'Offre'),
      };
    }
    if (fav.itemType === 'flight') {
      return {
        title: `${item.originCode || ''} → ${item.destinationCode || ''}`,
        subtitle: `${item.airlineId?.name || ''} ${item.flightNumber || ''}`,
        image: null,
        href: `/flights?origin=${item.originCode}&destination=${item.destinationCode}&departureDate=${String(item.departureTime || '').slice(0, 10)}&passengers=1&cabinClass=${item.cabinClass}`,
        price: item.price ? formatCurrency(item.price, item.currency || 'TND', language) : null,
        typeLabel: t('nav.flights', 'Vol'),
      };
    }
    return { title: fav.itemType, subtitle: '', image: null, href: '#', price: null, typeLabel: fav.itemType };
  };

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} onRetry={load} />}
      {favorites.length === 0 ? (
        <EmptyState
          icon={Heart}
          title={t('client.noFavorites', 'Aucun favori pour le moment')}
          action={<Link to="/hotels" className="btn-primary">{t('client.exploreHotels', 'Découvrir les hôtels')}</Link>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {favorites.map((fav) => {
            const info = itemInfo(fav);
            return (
              <div key={fav._id} className="card-surface overflow-hidden">
                <Link to={info.href} className="block">
                  <SmartImage src={info.image} alt={info.title} className="h-40 w-full object-cover" />
                </Link>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-brand-cyan">{info.typeLabel}</span>
                    <button
                      type="button"
                      disabled={removing === fav._id}
                      onClick={() => remove(fav)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                      title={t('client.removeFavorite', 'Retirer des favoris')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <Link to={info.href} className="mt-1.5 block">
                    <h3 className="font-display text-base font-bold text-brand-navy hover:text-brand-cyan">{info.title}</h3>
                    {info.subtitle && <p className="mt-0.5 text-xs text-slate-500">{info.subtitle}</p>}
                    {info.price && <p className="mt-2 text-sm font-extrabold text-brand-navy">{info.price}</p>}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const MyRecommendationsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    aiService.myRecommendations().then(setItems).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;
  if (items.length === 0) {
    return (
      <EmptyState
        icon={Sparkles}
        title={t('common.noResults')}
        action={<Link to="/recommendations" className="btn-primary">{t('home.tryRecommender')}</Link>}
      />
    );
  }

  return (
    <div className="space-y-4">
      {items.map((rec) => (
        <div key={rec._id} className="card-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-bold text-brand-navy">
              {t('recommender.budget', 'Budget')}: {formatCurrency(rec.criteria?.budget, rec.currency || 'TND', language)} · {rec.criteria?.travelers} {t('recommender.travelers')}
            </span>
            <span>{formatDate(rec.createdAt, language)}</span>
          </div>
          <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{rec.explanation}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(rec.results || []).map((r, i) => (
              <Link
                key={i}
                to={`/offers/${r.offerId?.slug || r.offerId?._id}`}
                className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-brand-cyan hover:bg-brand-cyan hover:text-white"
              >
                {getLocalized(r.offerId?.title, language)} ({r.score}/100)
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export const MyConversationsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [list, setList] = useState([]);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadList = async () => {
    setLoading(true);
    try {
      const data = await aiService.myConversations();
      setList(data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  const openThread = async (id) => {
    const conv = await aiService.getConversation(id, language);
    setActive(conv);
  };

  const deleteThread = async (id) => {
    await aiService.deleteConversation(id);
    if (active?._id === id) setActive(null);
    loadList();
  };

  if (loading) return <Spinner />;
  if (list.length === 0 && !active) {
    return (
      <EmptyState
        icon={Bot}
        title={t('common.noResults')}
        action={
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('yi:open-chat'))}
            className="btn-primary"
          >
            {t('home.openChatbot')}
          </button>
        }
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-2 lg:col-span-1">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('yi:open-chat'))}
          className="btn-primary w-full py-2 text-xs"
        >
          <MessageSquare className="h-3.5 w-3.5" /> {t('client.newConversation', 'Nouvelle conversation')}
        </button>
        {list.map((c) => (
          <div
            key={c._id}
            className={`card-surface flex cursor-pointer items-center justify-between gap-2 p-3.5 transition ${
              active?._id === c._id ? 'border-brand-cyan ring-2 ring-brand-sky/20' : ''
            }`}
            onClick={() => openThread(c._id)}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-brand-navy">{c.title}</p>
              <p className="text-[11px] text-slate-500">
                {String(c.language || 'fr').toUpperCase()} · {c.messageCount} msgs · {formatDate(c.lastMessageAt, language)}
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                deleteThread(c._id);
              }}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="card-surface p-5 lg:col-span-2">
        {!active ? (
          <p className="py-12 text-center text-sm text-slate-500">
            {t('client.selectConversation', 'Sélectionnez une conversation pour afficher les messages.')}
          </p>
        ) : (
          <div className="space-y-3">
            <h3 className="border-b border-slate-100 pb-3 font-display text-base font-bold text-brand-navy">
              {active.title}
            </h3>
            {active.messages?.map((m, idx) => (
              <div
                key={idx}
                className={`whitespace-pre-line rounded-xl p-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'ms-8 bg-brand-cyan text-white'
                    : 'me-8 border border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                {m.content}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const ClientProfilePage = () => {
  const { t } = useTranslation();
  const { user, setUser } = useAuth();
  const { setLanguage } = useLanguage();

  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
    preferredLanguage: user?.preferredLanguage || 'fr',
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const updated = await authService.updateMe(form);
      setUser(updated);
      await setLanguage(updated.preferredLanguage, false);
      setMsg(t('client.profileUpdated', 'Profil mis à jour avec succès.'));
    } catch (error) {
      setErr(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card-surface max-w-2xl p-6 sm:p-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-brand-cyan">
          <UserIcon className="h-6 w-6" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-brand-navy">
            {user?.firstName} {user?.lastName}
          </h2>
          <p className="text-xs text-slate-500">{user?.email} · {t(`roles.${user?.role}`)}</p>
        </div>
      </div>

      {err && <div className="mb-4"><ErrorAlert message={err} /></div>}
      {msg && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">{msg}</div>}

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">{t('auth.firstName')}</label>
            <input className="input-field" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">{t('auth.lastName')}</label>
            <input className="input-field" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">{t('auth.phone')}</label>
            <input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">{t('auth.language')}</label>
            <select
              className="input-field"
              value={form.preferredLanguage}
              onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
            >
              <option value="fr">Français</option>
              <option value="en">English</option>
              <option value="ar">العربية (RTL)</option>
            </select>
          </div>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? t('common.loading') : t('common.save')}
        </button>
      </form>
    </div>
  );
};
