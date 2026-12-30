import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Briefcase,
  Check,
  Clock,
  Info,
  Plane,
  PlaneLanding,
  PlaneTakeoff,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { SmartImage } from '../../components/common/SmartImage.jsx';
import { EmptyState, ErrorAlert, Modal, Spinner, StatusBadge } from '../../components/common/UI.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { flightReservationService, flightService } from '../../services/api.js';
import {
  addDaysISO,
  cabinClassLabel,
  formatCurrency,
  formatDate,
  formatDuration,
  formatTime,
  getLocalized,
  todayISO,
} from '../../utils/format.js';

const makeKey = (prefix) => {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return `${prefix}-${crypto.randomUUID()}`;
  } catch {
    // Fall back when crypto.randomUUID is unavailable.
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const dayDiff = (a, b) => {
  if (!a || !b) return 0;
  const x = new Date(a);
  const y = new Date(b);
  x.setUTCHours(0, 0, 0, 0);
  y.setUTCHours(0, 0, 0, 0);
  return Math.round((y - x) / 86400000);
};

const AirlineAvatar = ({ airline }) => {
  if (airline?.logo) {
    return (
      <SmartImage
        src={airline.logo}
        alt={airline.name}
        className="h-10 w-10 rounded-xl border border-slate-200 bg-white object-contain p-1"
      />
    );
  }
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-navy text-xs font-extrabold text-white">
      {airline?.iataCode || '✈'}
    </span>
  );
};

export const FlightsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [options, setOptions] = useState(null);
  const [form, setForm] = useState({
    origin: searchParams.get('origin') || '',
    destination: searchParams.get('destination') || '',
    departureDate: searchParams.get('departureDate') || '',
    returnDate: searchParams.get('returnDate') || '',
    passengers: searchParams.get('passengers') || '1',
    cabinClass: searchParams.get('cabinClass') || 'economy',
  });
  const [sort, setSort] = useState(searchParams.get('sort') || 'price_asc');
  const [maxStops, setMaxStops] = useState(searchParams.get('maxStops') || '');

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  const [outboundId, setOutboundId] = useState('');
  const [returnId, setReturnId] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [passengerNames, setPassengerNames] = useState([]);
  const [contact, setContact] = useState({
    fullName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [paymentMethod, setPaymentMethod] = useState('card_simulated');
  const [specialRequests, setSpecialRequests] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const idemKeys = useRef({ outbound: makeKey('flt-out'), return: makeKey('flt-ret') });

  useEffect(() => {
    flightService
      .options()
      .then((data) => {
        setOptions(data);
        const today = todayISO();
        const dates = (data.availableDates || []).filter((d) => d >= today);
        if (!searchParams.get('origin') && !searchParams.get('destination')) {
          const origins = data.origins || [];
          const dests = data.destinations || [];
          const origin = origins.find((o) => o.code === 'TUN') || origins[0];
          const destination =
            dests.find((d) => d.code === 'IST') || dests.find((d) => d.code !== origin?.code) || dests[0];
          const nextForm = {
            origin: origin?.code || '',
            destination: destination?.code || '',
            departureDate: dates[0] || addDaysISO(new Date(), 7),
            returnDate: '',
            passengers: '1',
            cabinClass: 'economy',
          };
          setForm(nextForm);
          runSearch(nextForm, { price_asc: 'price_asc' }, '');
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (searchParams.get('origin') || searchParams.get('destination')) {
      runSearch(
        {
          origin: searchParams.get('origin') || '',
          destination: searchParams.get('destination') || '',
          departureDate: searchParams.get('departureDate') || '',
          returnDate: searchParams.get('returnDate') || '',
          passengers: searchParams.get('passengers') || '1',
          cabinClass: searchParams.get('cabinClass') || 'economy',
        },
        { sort: searchParams.get('sort') || 'price_asc' },
        searchParams.get('maxStops') || ''
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user) {
      setContact((prev) => ({
        ...prev,
        fullName: prev.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '',
      }));
    }
  }, [user]);

  const runSearch = useCallback(
    async (searchForm, searchSort = sort, stops = maxStops) => {
      setLoading(true);
      setError('');
      setSearched(true);
      setOutboundId('');
      setReturnId('');
      try {
        const res = await flightService.list({
          origin: searchForm.origin || undefined,
          destination: searchForm.destination || undefined,
          departureDate: searchForm.departureDate || undefined,
          returnDate: searchForm.returnDate || undefined,
          passengers: searchForm.passengers || 1,
          cabinClass: searchForm.cabinClass || 'economy',
          sort: typeof searchSort === 'string' ? searchSort : searchSort?.sort || 'price_asc',
          maxStops: stops || undefined,
        });
        setResult(res);
      } catch (err) {
        setError(err.message);
        setResult(null);
      } finally {
        setLoading(false);
      }
    },
    [maxStops, sort]
  );

  const submitSearch = (e) => {
    e?.preventDefault();
    const p = new URLSearchParams();
    Object.entries(form).forEach(([k, v]) => {
      if (v) p.set(k, v);
    });
    if (sort) p.set('sort', sort);
    if (maxStops !== '') p.set('maxStops', maxStops);
    setSearchParams(p);
    runSearch(form, { sort }, maxStops);
  };

  const swap = () => {
    setForm((f) => ({ ...f, origin: f.destination, destination: f.origin }));
  };

  const changeSort = (value) => {
    setSort(value);
    const p = new URLSearchParams(searchParams);
    if (value) p.set('sort', value);
    setSearchParams(p, { replace: true });
    runSearch(form, { sort: value }, maxStops);
  };

  const changeStops = (value) => {
    setMaxStops(value);
    const p = new URLSearchParams(searchParams);
    if (value !== '') p.set('maxStops', value);
    else p.delete('maxStops');
    setSearchParams(p, { replace: true });
    runSearch(form, { sort }, value);
  };

  const outbound = result?.data || [];
  const returnFlights = result?.returnFlights || [];
  const selectedOutbound = outbound.find((f) => f._id === outboundId) || null;
  const selectedReturn = returnFlights.find((f) => f._id === returnId) || null;
  const passengers = Math.max(1, Number(form.passengers) || 1);
  const roundTrip = Boolean(form.returnDate && selectedReturn);
  const grandTotal =
    ((selectedOutbound?.price || 0) + (selectedReturn?.price || 0)) * passengers;

  const openBooking = () => {
    if (!selectedOutbound) return;
    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    setPassengerNames(Array.from({ length: passengers }, (_, i) => passengerNames[i] || ''));
    setBookingError('');
    setModalOpen(true);
  };

  const handleBook = async (e) => {
    e.preventDefault();
    if (!selectedOutbound || bookingBusy) return;
    setBookingBusy(true);
    setBookingError('');
    try {
      const basePayload = {
        passengers,
        cabinClass: selectedOutbound.cabinClass,
        passengerNames: passengerNames.map((n) => n.trim()).filter(Boolean),
        contactInfo: {
          fullName: contact.fullName.trim(),
          email: contact.email.trim(),
          phone: contact.phone.trim(),
        },
        specialRequests: specialRequests.trim(),
        paymentMethod,
      };
      const outRes = await flightReservationService.create({
        ...basePayload,
        flightId: selectedOutbound._id,
        idempotencyKey: idemKeys.current.outbound,
      });
      let retRes = null;
      if (selectedReturn) {
        retRes = await flightReservationService.create({
          ...basePayload,
          flightId: selectedReturn._id,
          cabinClass: selectedReturn.cabinClass,
          idempotencyKey: idemKeys.current.return,
        });
      }
      setConfirmation({ outbound: outRes, return: retRes });
      setModalOpen(false);
      idemKeys.current = { outbound: makeKey('flt-out'), return: makeKey('flt-ret') };
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setBookingBusy(false);
    }
  };

  const uniqueDestinations = useMemo(() => {
    const list = options?.destinations || [];
    const origin = form.origin;
    const filtered = list.filter((d) => d.code !== origin);
    return filtered.length ? filtered : list;
  }, [options, form.origin]);

  const FlightCard = ({ flight, direction }) => {
    const selected = direction === 'outbound' ? outboundId === flight._id : returnId === flight._id;
    const airline = flight.airlineId || {};
    const originCity = getLocalized(flight.originCity, language);
    const destCity = getLocalized(flight.destinationCity, language);
    const arrivedNextDay = dayDiff(flight.departureTime, flight.arrivalTime) > 0;
    return (
      <div
        className={`card-surface overflow-hidden p-5 transition ${
          selected ? 'border-brand-cyan ring-2 ring-brand-sky/30' : 'hover:border-brand-cyan/40'
        }`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <AirlineAvatar airline={airline} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-brand-navy">
                {airline.name || t('flights.airline', 'Compagnie aérienne')}
              </p>
              <p className="text-[11px] text-slate-500">
                {flight.flightNumber} · {cabinClassLabel(flight.cabinClass, t)}
              </p>
            </div>
          </div>

          <div className="flex flex-1 items-center gap-3">
            <div className="text-center">
              <p className="font-display text-lg font-extrabold text-brand-navy">{formatTime(flight.departureTime, language)}</p>
              <p className="text-[11px] font-semibold text-slate-600">{flight.originCode}</p>
              <p className="max-w-[90px] truncate text-[10px] text-slate-400">{originCity}</p>
            </div>
            <div className="flex-1 text-center">
              <p className="flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500">
                <Clock className="h-3 w-3" /> {formatDuration(flight.durationMinutes)}
              </p>
              <div className="relative mx-auto my-1 h-px w-full max-w-[130px] bg-slate-300">
                <Plane className="absolute -top-1.5 end-0 h-3 w-3 rotate-90 text-brand-cyan" />
              </div>
              <p className={`text-[10px] font-bold ${flight.stops === 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                {flight.stops === 0
                  ? t('flights.direct', 'Direct')
                  : `${flight.stops} ${t('flights.stops', 'escale(s)')}${flight.stopoverCity ? ` · ${flight.stopoverCity}` : ''}`}
              </p>
            </div>
            <div className="text-center">
              <p className="font-display text-lg font-extrabold text-brand-navy">
                {formatTime(flight.arrivalTime, language)}
                {arrivedNextDay && <sup className="ms-0.5 text-[10px] text-brand-amber">+1</sup>}
              </p>
              <p className="text-[11px] font-semibold text-slate-600">{flight.destinationCode}</p>
              <p className="max-w-[90px] truncate text-[10px] text-slate-400">{destCity}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-4 border-t border-slate-100 pt-3 lg:min-w-[200px] lg:flex-col lg:items-end lg:border-s-0 lg:border-t-0 lg:pt-0">
            <div className="text-start lg:text-end">
              <p className="font-display text-xl font-extrabold text-brand-navy">
                {formatCurrency(flight.price, flight.currency || 'TND', language)}
              </p>
              <p className="text-[10px] text-slate-400">
                {t('flights.perPassenger', 'par passager')} ·{' '}
                {formatCurrency(flight.price * passengers, flight.currency || 'TND', language)}{' '}
                × {passengers}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 lg:justify-end">
                {flight.isDemo && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    {t('common.demoBadge', 'Démo')}
                  </span>
                )}
                {flight.refundable && (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    {t('flights.refundable', 'Remboursable')}
                  </span>
                )}
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${flight.availableSeats <= 5 ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-600'}`}>
                  {flight.availableSeats} {t('common.seatsLeft', 'places restantes')}
                </span>
              </div>
            </div>
            <button
              type="button"
              disabled={flight.availableSeats < passengers}
              onClick={() => {
                if (direction === 'outbound') setOutboundId(selected ? '' : flight._id);
                else setReturnId(selected ? '' : flight._id);
              }}
              className={selected ? 'btn-amber w-full py-2 text-xs' : 'btn-primary w-full py-2 text-xs'}
            >
              {selected ? (
                <>
                  <Check className="h-3.5 w-3.5" /> {t('flights.selected', 'Sélectionné')}
                </>
              ) : (
                <>
                  {t('flights.select', 'Choisir')} <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Briefcase className="h-3 w-3 text-brand-cyan" /> {flight.baggageIncluded || '1 bagage cabine 7kg'}
          </span>
          <span className="inline-flex items-center gap-1">
            <PlaneTakeoff className="h-3 w-3 text-brand-cyan" /> {flight.originAirport}
          </span>
          <span className="inline-flex items-center gap-1">
            <PlaneLanding className="h-3 w-3 text-brand-cyan" /> {flight.destinationAirport}
          </span>
          <span>{formatDate(flight.departureTime, language)}</span>
        </div>
      </div>
    );
  };

  const meta = result?.meta;

  return (
    <div className="min-h-screen bg-brand-surface pb-16">
      <section className="relative overflow-hidden bg-brand-navy py-12 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{
            backgroundImage:
              'url(https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1800&q=80)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-navy via-brand-navy/90 to-brand-cyan/60" />
        <div className="section-shell relative">
          <span className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-brand-amber">
            <AlertTriangle className="h-3.5 w-3.5" />
            {t('flights.heroBadge', 'Vols en mode démonstration transparent')}
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
            {t('flights.title', 'Comparez nos vols')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-sky-100 sm:text-base">
            {t('flights.subtitle', 'Recherchez un aller simple ou aller-retour, choisissez votre cabine et réservez en TND. Les disponibilités affichées proviennent de notre base de démonstration.')}
          </p>
        </div>
      </section>

      <div className="section-shell relative z-10 -mt-7">
        <form onSubmit={submitSearch} className="card-surface p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {t('flights.origin', 'Ville de départ')}
              </label>
              <select className="input-field" value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value, destination: e.target.value === form.destination ? '' : form.destination })}>
                <option value="">{t('flights.anyOrigin', 'Toutes origines')}</option>
                {(options?.origins || []).map((o) => (
                  <option key={o.code} value={o.code}>
                    {o.code} — {getLocalized(o.city, language)}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end justify-center lg:col-span-1">
              <button type="button" onClick={swap} className="btn-secondary mb-0.5 w-full px-3 py-2.5" title={t('flights.swap', 'Inverser')}>
                <ArrowLeftRight className="h-4 w-4" />
              </button>
            </div>
            <div className="lg:col-span-3">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {t('flights.destination', 'Destination')}
              </label>
              <select className="input-field" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })}>
                <option value="">{t('flights.anyDestination', 'Toutes destinations')}</option>
                {uniqueDestinations.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code} — {getLocalized(d.city, language)}
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {t('flights.departureDate', 'Date aller')}
              </label>
              <input
                type="date"
                min={todayISO()}
                value={form.departureDate}
                onChange={(e) => setForm({ ...form, departureDate: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div className="lg:col-span-3">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {t('flights.returnDate', 'Date retour (optionnel)')}
              </label>
              <input
                type="date"
                min={form.departureDate || todayISO()}
                value={form.returnDate}
                onChange={(e) => setForm({ ...form, returnDate: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-2">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {t('flights.passengers', 'Passagers')}
              </label>
              <input
                type="number"
                min="1"
                max="9"
                value={form.passengers}
                onChange={(e) => setForm({ ...form, passengers: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="lg:col-span-3">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {t('flights.cabin', 'Classe')}
              </label>
              <select className="input-field" value={form.cabinClass} onChange={(e) => setForm({ ...form, cabinClass: e.target.value })}>
                <option value="economy">{t('flights.economy', 'Économique')}</option>
                <option value="business">{t('flights.business', 'Affaires')}</option>
                <option value="first">{t('flights.first', 'Première')}</option>
              </select>
            </div>
            <div className="lg:col-span-3">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {t('flights.sortBy', 'Trier par')}
              </label>
              <select className="input-field" value={sort} onChange={(e) => changeSort(e.target.value)}>
                <option value="price_asc">{t('hotels.sortPriceAsc', 'Prix croissant')}</option>
                <option value="price_desc">{t('hotels.sortPriceDesc', 'Prix décroissant')}</option>
                <option value="duration_asc">{t('flights.sortDuration', 'Durée croissante')}</option>
                <option value="departure_asc">{t('flights.sortDeparture', 'Départ le plus tôt')}</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {t('flights.stops', 'Escales')}
              </label>
              <select className="input-field" value={maxStops} onChange={(e) => changeStops(e.target.value)}>
                <option value="">{t('common.all', 'Tous')}</option>
                <option value="0">{t('flights.directOnly', 'Direct uniquement')}</option>
                <option value="1">{t('flights.maxOneStop', '1 escale max')}</option>
              </select>
            </div>
            <div className="flex items-end lg:col-span-2">
              <button type="submit" disabled={loading} className="btn-primary w-full">
                <Search className="h-4 w-4" />
                {t('common.search', 'Rechercher')}
              </button>
            </div>
          </div>

          {options?.availableDates?.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
              <span className="text-[11px] font-semibold text-slate-500">
                {t('flights.availableDates', 'Dates de démonstration disponibles')} :
              </span>
              {options.availableDates
                .filter((d) => d >= todayISO())
                .slice(0, 12)
                .map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      const next = { ...form, departureDate: d };
                      setForm(next);
                    }}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                      form.departureDate === d
                        ? 'border-brand-cyan bg-sky-50 text-brand-cyan'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {formatDate(d, language)}
                  </button>
                ))}
            </div>
          )}
        </form>
      </div>

      <div className="section-shell mt-7">
        <div className="mb-5 flex flex-wrap items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-bold">
              {t('flights.demoTitle', 'Mode démonstration — aucune disponibilité réelle en direct')}
            </p>
            <p className="mt-1 leading-relaxed">
              {meta?.providerNotice ||
                t('flights.demoNotice', 'Les horaires, compagnies et tarifs affichés sont des données de démonstration stockées dans MongoDB. Aucune API de vols live n’est connectée. Configurez FLIGHT_API_KEY et FLIGHT_API_URL pour une intégration réelle.')}
            </p>
          </div>
        </div>

        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorAlert message={error} onRetry={() => runSearch(form, { sort }, maxStops)} />
        ) : !searched ? (
          <Spinner label={t('common.loading', 'Chargement...')} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className={`${selectedOutbound ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-6`}>
              <div>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-extrabold text-brand-navy">
                     {t('flights.outboundTitle', 'Vols allers')}{' '}
                    <span className="text-sm font-semibold text-slate-500">({result?.totals?.outbound ?? outbound.length})</span>
                  </h2>
                  <span className="text-[11px] text-slate-500">
                    {form.origin || '—'} → {form.destination || '—'} · {form.departureDate ? formatDate(form.departureDate, language) : '—'}
                  </span>
                </div>
                {outbound.length === 0 ? (
                  <EmptyState
                    icon={Plane}
                    title={t('flights.noFlights', 'Aucun vol trouvé pour ces critères')}
                    description={t('flights.noFlightsDesc', 'Essayez une autre date parmi les dates disponibles, une autre ville ou une autre classe.')}
                  />
                ) : (
                  <div className="space-y-3">
                    {outbound.map((f) => (
                      <FlightCard key={f._id} flight={f} direction="outbound" />
                    ))}
                  </div>
                )}
              </div>

              {form.returnDate && (
                <div>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h2 className="font-display text-lg font-extrabold text-brand-navy">
                      {t('flights.returnTitle', 'Vols retours')}{' '}
                      <span className="text-sm font-semibold text-slate-500">({result?.totals?.return ?? returnFlights.length})</span>
                    </h2>
                    <span className="text-[11px] text-slate-500">
                      {form.destination || '—'} → {form.origin || '—'} · {formatDate(form.returnDate, language)}
                    </span>
                  </div>
                  {returnFlights.length === 0 ? (
                    <EmptyState
                      icon={PlaneLanding}
                      title={t('flights.noReturnFlights', 'Aucun vol retour pour cette date')}
                      description={t('flights.noReturnDesc', 'Choisissez une autre date de retour ou réservez un aller simple.')}
                    />
                  ) : (
                    <div className="space-y-3">
                      {returnFlights.map((f) => (
                        <FlightCard key={f._id} flight={f} direction="return" />
                      ))}
                    </div>
                  )}
                  <p className="mt-3 text-[11px] text-slate-500">
                    {t('flights.returnOptional', 'Le retour est optionnel : vous pouvez réserver uniquement l’aller.')}
                  </p>
                </div>
              )}
            </div>

            {selectedOutbound && (
              <aside className="lg:col-span-4">
                <div className="card-surface sticky top-24 p-5">
                  <h3 className="font-display text-base font-extrabold text-brand-navy">
                    {t('flights.summaryTitle', 'Récapitulatif de sélection')}
                  </h3>
                  <div className="mt-4 space-y-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-brand-cyan">
                        {t('flights.outboundLabel', 'Aller')}
                      </p>
                      <p className="mt-1 text-sm font-bold text-brand-navy">
                        {selectedOutbound.originCode} → {selectedOutbound.destinationCode}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {formatDate(selectedOutbound.departureTime, language)} · {formatTime(selectedOutbound.departureTime, language)} → {formatTime(selectedOutbound.arrivalTime, language)} · {selectedOutbound.flightNumber}
                      </p>
                      <p className="mt-1 text-xs font-bold text-brand-navy">
                        {formatCurrency(selectedOutbound.price * passengers, selectedOutbound.currency || 'TND', language)}
                      </p>
                    </div>
                    {selectedReturn ? (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-brand-cyan">
                          {t('flights.returnLabel', 'Retour')}
                        </p>
                        <p className="mt-1 text-sm font-bold text-brand-navy">
                          {selectedReturn.originCode} → {selectedReturn.destinationCode}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formatDate(selectedReturn.departureTime, language)} · {formatTime(selectedReturn.departureTime, language)} → {formatTime(selectedReturn.arrivalTime, language)} · {selectedReturn.flightNumber}
                        </p>
                        <p className="mt-1 text-xs font-bold text-brand-navy">
                          {formatCurrency(selectedReturn.price * passengers, selectedReturn.currency || 'TND', language)}
                        </p>
                      </div>
                    ) : (
                      form.returnDate && (
                        <p className="rounded-xl border border-dashed border-slate-200 p-3 text-[11px] text-slate-500">
                          {t('flights.returnNotSelected', 'Aucun vol retour sélectionné (aller simple).')}
                        </p>
                      )
                    )}
                  </div>

                  <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>{t('flights.passengers', 'Passagers')}</span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Users className="h-3 w-3" /> {passengers}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>{t('flights.cabin', 'Classe')}</span>
                      <span className="font-semibold">{cabinClassLabel(selectedOutbound.cabinClass, t)}</span>
                    </div>
                    <div className="flex justify-between pt-1 text-base font-extrabold text-brand-navy">
                      <span>{t('flights.total', 'Total')}</span>
                      <span>{formatCurrency(grandTotal, selectedOutbound.currency || 'TND', language)}</span>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      {roundTrip
                        ? t('flights.twoReservationsNote', 'Un aller-retour génère deux réservations de vol distinctes.')
                        : t('flights.serverPriceNote', 'Le total est recalculé par le serveur à la confirmation.')}
                    </p>
                  </div>

                  <button type="button" onClick={openBooking} className="btn-primary mt-4 w-full">
                    {user ? t('flights.bookSelection', 'Réserver la sélection') : t('offerDetail.loginToBook', 'Connectez-vous pour réserver')}
                  </button>
                  <Link
                    to={`/client/reservations`}
                    className="mt-2 block text-center text-[11px] font-semibold text-brand-cyan hover:underline"
                  >
                    {t('flights.myFlightReservations', 'Voir mes réservations de vols')}
                  </Link>
                </div>
              </aside>
            )}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => !bookingBusy && setModalOpen(false)}
        title={t('flights.bookingTitle', 'Finaliser la réservation du vol')}
      >
        {selectedOutbound && (
          <form onSubmit={handleBook} className="space-y-4">
            <div className="rounded-xl bg-amber-50 p-3 text-[11px] font-medium text-amber-900">
              <AlertTriangle className="me-1 inline h-3.5 w-3.5" />
              {t('flights.demoBookingNote', 'Vol de démonstration : la réservation crée une réservation et un paiement simulé en TND, sans billet réel émis.')}
            </div>

            <div className="rounded-xl border border-slate-200 p-3 text-xs">
              <p className="font-bold text-brand-navy">
                {selectedOutbound.originCode} → {selectedOutbound.destinationCode} · {selectedOutbound.flightNumber}
              </p>
              <p className="mt-1 text-slate-500">
                {getLocalized(selectedOutbound.airlineId?.name, language) || selectedOutbound.airlineId?.name} ·{' '}
                {formatDate(selectedOutbound.departureTime, language)} · {formatTime(selectedOutbound.departureTime, language)}
              </p>
              {selectedReturn && (
                <p className="mt-1 border-t border-slate-100 pt-1 text-slate-500">
                  {t('flights.returnLabel', 'Retour')} : {selectedReturn.originCode} → {selectedReturn.destinationCode} · {selectedReturn.flightNumber} ·{' '}
                  {formatDate(selectedReturn.departureTime, language)} · {formatTime(selectedReturn.departureTime, language)}
                </p>
              )}
            </div>

            <div>
              <p className="mb-2 text-xs font-bold text-slate-700">
                {t('flights.passengerNames', 'Noms des passagers')} ({passengers})
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {passengerNames.map((_, idx) => (
                  <input
                    key={idx}
                    className="input-field py-2 text-xs"
                    placeholder={`${t('flights.passenger', 'Passager')} ${idx + 1}`}
                    value={passengerNames[idx] || ''}
                    onChange={(e) => {
                      const next = [...passengerNames];
                      next[idx] = e.target.value;
                      setPassengerNames(next);
                    }}
                  />
                ))}
              </div>
              <p className="mt-1 text-[10px] text-slate-400">
                {t('flights.passengerNamesNote', 'Optionnel en mode démonstration — les noms sont enregistrés avec la réservation.')}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                className="input-field py-2 text-xs"
                placeholder={t('hotels.fullName', 'Nom complet')}
                value={contact.fullName}
                onChange={(e) => setContact({ ...contact, fullName: e.target.value })}
                required
              />
              <input
                type="email"
                className="input-field py-2 text-xs"
                placeholder={t('auth.email', 'Adresse e-mail')}
                value={contact.email}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
                required
              />
            </div>
            <input
              className="input-field py-2 text-xs"
              placeholder={t('auth.phone', 'Téléphone')}
              value={contact.phone}
              onChange={(e) => setContact({ ...contact, phone: e.target.value })}
            />
            <select
              className="input-field py-2 text-xs"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="card_simulated">{t('offerDetail.cardSimulated', 'Carte simulée (confirmation immédiate)')}</option>
              <option value="bank_transfer">{t('offerDetail.bankTransfer', 'Virement bancaire (validation agent)')}</option>
              <option value="agency_cash">{t('offerDetail.agencyCash', 'Paiement en agence (validation agent)')}</option>
            </select>
            <textarea
              rows={2}
              className="input-field py-2 text-xs"
              placeholder={t('offerDetail.specialRequests', 'Demandes particulières')}
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
            />

            {bookingError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                {bookingError}
              </div>
            )}

            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
              <div>
                <p className="text-[11px] text-slate-500">{t('flights.totalToPay', 'Total à régler')}</p>
                <p className="font-display text-lg font-extrabold text-brand-navy">
                  {formatCurrency(grandTotal, selectedOutbound.currency || 'TND', language)}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" /> {t('flights.seatsGuarded', 'Places contrôlées atomiquement')}
              </span>
            </div>

            <button type="submit" disabled={bookingBusy} className="btn-primary w-full">
              <Plane className="h-4 w-4" />
              {bookingBusy ? t('common.loading', 'Chargement...') : t('flights.confirmBooking', 'Confirmer la réservation')}
            </button>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(confirmation)}
        onClose={() => setConfirmation(null)}
        title={t('flights.bookingSuccess', 'Réservation de vol enregistrée !')}
        maxWidth="max-w-lg"
      >
        {confirmation && (
          <div className="space-y-4 text-sm">
            <div className="rounded-2xl bg-emerald-50 p-4 text-center">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Check className="h-6 w-6" />
              </div>
              <p className="text-xs text-emerald-700">{t('flights.reservationRef', 'Référence')}</p>
              <p className="mt-1 font-mono text-lg font-extrabold text-brand-navy">
                {confirmation.outbound?.reservation?.reservationRef}
              </p>
              <StatusBadge status={confirmation.outbound?.reservation?.status} />
              {confirmation.return?.reservation && (
                <>
                  <p className="mt-3 text-xs text-emerald-700">{t('flights.returnReservationRef', 'Référence retour')}</p>
                  <p className="font-mono text-lg font-extrabold text-brand-navy">
                    {confirmation.return.reservation.reservationRef}
                  </p>
                  <StatusBadge status={confirmation.return.reservation.status} />
                </>
              )}
            </div>
            <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
              <p className="font-bold text-brand-navy">
                {t('flights.confirmationTotal', 'Montant total')} :{' '}
                {formatCurrency(
                  (confirmation.outbound?.reservation?.totalPrice || 0) +
                    (confirmation.return?.reservation?.totalPrice || 0),
                  confirmation.outbound?.reservation?.currency || 'TND',
                  language
                )}
              </p>
              <p className="mt-1">
                {t('flights.paymentStatus', 'Statut du paiement')} : {confirmation.outbound?.payment?.status || '—'}
                {confirmation.return?.payment ? ` / ${confirmation.return.payment.status}` : ''}
              </p>
              <p className="mt-2 text-[11px] text-slate-500">
                {t('flights.confirmationHint', 'Retrouvez vos billets de démonstration, paiements et annulations dans votre espace client.')}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/client/reservations" className="btn-primary flex-1" onClick={() => setConfirmation(null)}>
                {t('hotels.myReservations', 'Mes réservations')}
              </Link>
              <button type="button" onClick={() => setConfirmation(null)} className="btn-secondary">
                {t('common.close', 'Fermer')}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default FlightsPage;
