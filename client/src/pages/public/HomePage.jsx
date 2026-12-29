import {
  ArrowRight,
  Award,
  Bot,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  Globe2,
  Hotel,
  MapPin,
  Plane,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Tag,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { DestinationCard } from '../../components/catalog/DestinationCard.jsx';
import { HotelCard } from '../../components/catalog/HotelCard.jsx';
import { OfferCard } from '../../components/catalog/OfferCard.jsx';
import { SmartImage } from '../../components/common/SmartImage.jsx';
import { ErrorAlert, Spinner } from '../../components/common/UI.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import {
  catalogService,
  flightService,
  hotelService,
  reviewService,
} from '../../services/api.js';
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

const TABS = [
  { id: 'hotels', icon: Building2 },
  { id: 'flights', icon: Plane },
  { id: 'offers', icon: Tag },
  { id: 'destinations', icon: Compass },
];

export const HomePage = () => {
  const { t } = useTranslation();
  const { language, isRTL } = useLanguage();
  const navigate = useNavigate();

  const [tab, setTab] = useState('hotels');
  const [destinations, setDestinations] = useState([]);
  const [allDestinations, setAllDestinations] = useState([]);
  const [offers, setOffers] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [flights, setFlights] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [flightOptions, setFlightOptions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [hotelSearch, setHotelSearch] = useState({
    destinationId: '',
    checkIn: addDaysISO(new Date(), 7),
    checkOut: addDaysISO(new Date(), 10),
    guests: '2',
    rooms: '1',
  });
  const [flightSearch, setFlightSearch] = useState({
    origin: 'TUN',
    destination: 'IST',
    departureDate: '',
    returnDate: '',
    passengers: '1',
    cabinClass: 'economy',
  });
  const [offerSearch, setOfferSearch] = useState('');
  const [destSearch, setDestSearch] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [destRes, allDestRes, offerRes, featuredOfferRes, hotelRes, flightRes, reviewRes, optRes] =
        await Promise.all([
          catalogService.listDestinations({ featured: 'true', limit: 6 }),
          catalogService.listDestinations({ limit: 60 }),
          catalogService.listOffers({ featured: 'true', limit: 6 }),
          catalogService.listOffers({ limit: 6, sort: 'featured' }),
          hotelService.list({ limit: 6, sort: 'rating_desc' }),
          flightService.list({ sort: 'price_asc' }).catch(() => ({ data: [] })),
          reviewService.list({ limit: 9 }).catch(() => ({ data: [] })),
          flightService.options().catch(() => null),
        ]);

      const destList = destRes.data || [];
      const allDests = allDestRes.data || destList;
      setDestinations(destList);
      setAllDestinations(allDests);
      setOffers((offerRes.data || []).length ? offerRes.data || [] : featuredOfferRes.data || []);
      setHotels(hotelRes.data || []);
      setReviews(reviewRes.data || []);
      setFlightOptions(optRes);
      if (optRes?.origins?.length) {
        const origins = optRes.origins;
        const dests = optRes.destinations || [];
        const defaultOrigin = origins.find((o) => o.code === 'TUN') || origins[0];
        const defaultDest = dests.find((d) => d.code === 'IST') || dests.find((d) => d.code !== defaultOrigin.code) || dests[0];
        const dates = (optRes.availableDates || []).filter((d) => d >= todayISO());
        setFlightSearch((prev) => ({
          ...prev,
          origin: prev.origin || defaultOrigin.code,
          destination: prev.destination || defaultDest?.code || '',
          departureDate: prev.departureDate || dates[0] || addDaysISO(new Date(), 7),
        }));
      }
      const upcoming = (flightRes.data || []).filter((f) => new Date(f.departureTime) > new Date());
      setFlights((upcoming.length ? upcoming : flightRes.data || []).slice(0, 4));
    } catch (err) {
      setError(err.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    if (tab === 'hotels') {
      const p = new URLSearchParams();
      Object.entries(hotelSearch).forEach(([k, v]) => {
        if (v) p.set(k, v);
      });
      navigate(`/hotels?${p.toString()}`);
    } else if (tab === 'flights') {
      const p = new URLSearchParams();
      Object.entries(flightSearch).forEach(([k, v]) => {
        if (v) p.set(k, v);
      });
      navigate(`/flights?${p.toString()}`);
    } else if (tab === 'offers') {
      const p = new URLSearchParams();
      if (offerSearch.trim()) p.set('search', offerSearch.trim());
      navigate(`/offers?${p.toString()}`);
    } else {
      const p = new URLSearchParams();
      if (destSearch.trim()) p.set('search', destSearch.trim());
      navigate(`/destinations?${p.toString()}`);
    }
  };

  const experiences = useMemo(() => {
    const list = [];
    destinations.forEach((d) => {
      const attraction = d.attractions?.[0];
      list.push({
        id: `exp-${d._id}`,
        destination: d,
        title: attraction
          ? getLocalized(attraction.name, language)
          : getLocalized(d.name, language),
        description: attraction
          ? getLocalized(attraction.description, language)
          : getLocalized(d.description, language),
        image: d.gallery?.[0] || d.coverImage,
        region: t(`regions.${d.region}`, d.region),
      });
    });
    return list.slice(0, 6);
  }, [destinations, language, t]);

  const averageRating = useMemo(() => {
    const rated = hotels.filter((h) => Number(h.guestRating) > 0);
    if (!rated.length) return null;
    return (rated.reduce((sum, h) => sum + Number(h.guestRating), 0) / rated.length).toFixed(1);
  }, [hotels]);

  const featuredDest = destinations[0];

  return (
    <div className="overflow-hidden">
      {/* HERO */}
      <section className="relative min-h-[620px] overflow-hidden bg-brand-navy">
        <SmartImage
          src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=85"
          alt="Plage de sable blanc et mer turquoise"
          className="absolute inset-0 h-full w-full object-cover"
          loading="eager"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-brand-navy/95 via-brand-navy/80 to-brand-cyan/45" />
        <div className="absolute -end-24 top-20 h-72 w-72 rounded-full bg-brand-sky/20 blur-3xl" />
        <div className="absolute -start-16 bottom-0 h-64 w-64 rounded-full bg-brand-amber/20 blur-3xl" />

        <div className="section-shell relative pb-28 pt-16 sm:pt-20">
          <div className="max-w-3xl animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold text-brand-amber backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              {t('home.heroBadge')}
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {t('home.heroTitlePremium', 'Votre prochain voyage commence ici, au juste prix.')}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-sky-100 sm:text-lg">
              {t('home.heroSubtitlePremium', 'Hôtels réels, vols et séjours en dinars tunisiens (TND), cartes interactives et assistant IA trilingue. Une agence de voyage pensée pour être réellement utilisée.')}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-sky-100">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {t('home.heroPoint1', 'Réservation instantanée')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {t('home.heroPoint2', 'Prix affichés en TND')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {t('home.heroPoint3', 'Assistant IA FR · EN · AR')}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ADVANCED SEARCH */}
      <section className="section-shell relative z-20 -mt-20">
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
          <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-slate-100 bg-slate-50/80 px-3 pt-3">
            {TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-t-xl px-4 py-3 text-sm font-bold transition ${
                    active
                      ? 'bg-white text-brand-navy shadow-[0_-4px_12px_-8px_rgba(11,37,69,0.25)]'
                      : 'text-slate-500 hover:text-brand-navy'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-brand-cyan' : ''}`} />
                  {t(`home.tabs.${item.id}`, item.id === 'hotels' ? 'Hôtels' : item.id === 'flights' ? 'Vols' : item.id === 'offers' ? 'Séjours' : 'Destinations')}
                </button>
              );
            })}
          </div>

          <form onSubmit={submitSearch} className="p-4 sm:p-5">
            {tab === 'hotels' && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t('hotels.destination', 'Destination')}
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-brand-cyan" />
                    <select
                      className="input-field ps-9"
                      value={hotelSearch.destinationId}
                      onChange={(e) => setHotelSearch({ ...hotelSearch, destinationId: e.target.value })}
                    >
                      <option value="">{t('hotels.allDestinations', 'Toutes les destinations')}</option>
                      {allDestinations.map((d) => (
                        <option key={d._id} value={d._id}>
                          {getLocalized(d.name, language)} — {getLocalized(d.country, language)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t('hotels.checkIn', 'Arrivée')}
                  </label>
                  <input
                    type="date"
                    min={todayISO()}
                    className="input-field"
                    value={hotelSearch.checkIn}
                    onChange={(e) => setHotelSearch({ ...hotelSearch, checkIn: e.target.value })}
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t('hotels.checkOut', 'Départ')}
                  </label>
                  <input
                    type="date"
                    min={hotelSearch.checkIn || todayISO()}
                    className="input-field"
                    value={hotelSearch.checkOut}
                    onChange={(e) => setHotelSearch({ ...hotelSearch, checkOut: e.target.value })}
                  />
                </div>
                <div className="lg:col-span-1">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t('home.travelers', 'Pers.')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    className="input-field"
                    value={hotelSearch.guests}
                    onChange={(e) => setHotelSearch({ ...hotelSearch, guests: e.target.value })}
                  />
                </div>
                <div className="lg:col-span-1">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t('hotels.roomsLabel', 'Ch.')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    className="input-field"
                    value={hotelSearch.rooms}
                    onChange={(e) => setHotelSearch({ ...hotelSearch, rooms: e.target.value })}
                  />
                </div>
                <div className="flex items-end lg:col-span-2">
                  <button type="submit" className="btn-primary w-full">
                    <Search className="h-4 w-4" />
                    {t('common.search', 'Rechercher')}
                  </button>
                </div>
              </div>
            )}

            {tab === 'flights' && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t('flights.origin', 'Départ')}
                  </label>
                  <select
                    className="input-field"
                    value={flightSearch.origin}
                    onChange={(e) => setFlightSearch({ ...flightSearch, origin: e.target.value })}
                  >
                    {(flightOptions?.origins || []).map((o) => (
                      <option key={o.code} value={o.code}>{o.code} — {getLocalized(o.city, language)}</option>
                    ))}
                    {!flightOptions?.origins?.length && <option value="TUN">TUN — Tunis</option>}
                  </select>
                </div>
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t('flights.destination', 'Destination')}
                  </label>
                  <select
                    className="input-field"
                    value={flightSearch.destination}
                    onChange={(e) => setFlightSearch({ ...flightSearch, destination: e.target.value })}
                  >
                    {(flightOptions?.destinations || []).map((d) => (
                      <option key={d.code} value={d.code}>{d.code} — {getLocalized(d.city, language)}</option>
                    ))}
                    {!flightOptions?.destinations?.length && <option value="IST">IST — Istanbul</option>}
                  </select>
                </div>
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t('flights.departureDate', 'Aller')}
                  </label>
                  <input
                    type="date"
                    min={todayISO()}
                    className="input-field"
                    value={flightSearch.departureDate}
                    onChange={(e) => setFlightSearch({ ...flightSearch, departureDate: e.target.value })}
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t('flights.returnDate', 'Retour')}
                  </label>
                  <input
                    type="date"
                    min={flightSearch.departureDate || todayISO()}
                    className="input-field"
                    value={flightSearch.returnDate}
                    onChange={(e) => setFlightSearch({ ...flightSearch, returnDate: e.target.value })}
                  />
                </div>
                <div className="lg:col-span-1">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t('home.travelers', 'Pers.')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="9"
                    className="input-field"
                    value={flightSearch.passengers}
                    onChange={(e) => setFlightSearch({ ...flightSearch, passengers: e.target.value })}
                  />
                </div>
                <div className="lg:col-span-1">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {t('flights.cabin', 'Classe')}
                  </label>
                  <select
                    className="input-field"
                    value={flightSearch.cabinClass}
                    onChange={(e) => setFlightSearch({ ...flightSearch, cabinClass: e.target.value })}
                  >
                    <option value="economy">{t('flights.economy', 'Éco')}</option>
                    <option value="business">{t('flights.business', 'Affaires')}</option>
                    <option value="first">{t('flights.first', '1ère')}</option>
                  </select>
                </div>
                <div className="flex items-end lg:col-span-2">
                  <button type="submit" className="btn-primary w-full">
                    <Search className="h-4 w-4" />
                    {t('common.search', 'Rechercher')}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 lg:col-span-12">
                  <span className="me-1 rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-800">{t('common.demoBadge', 'Démo')}</span>
                  {t('home.flightsDemoHint', 'Les vols proviennent de notre base de démonstration : aucune disponibilité réelle en direct.')}
                </p>
              </div>
            )}

            {tab === 'offers' && (
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-slate-200 px-3.5">
                  <Search className="h-5 w-5 shrink-0 text-slate-400" />
                  <input
                    value={offerSearch}
                    onChange={(e) => setOfferSearch(e.target.value)}
                    placeholder={t('home.searchPlaceholder')}
                    className="w-full bg-transparent py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button type="submit" className="btn-primary px-7 py-3">
                  {t('home.searchBtn', 'Explorer les offres')}
                  <ArrowRight className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
                </button>
              </div>
            )}

            {tab === 'destinations' && (
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-slate-200 px-3.5">
                  <Compass className="h-5 w-5 shrink-0 text-slate-400" />
                  <input
                    value={destSearch}
                    onChange={(e) => setDestSearch(e.target.value)}
                    placeholder={t('home.destinationSearchPlaceholder', 'Ex : Hammamet, Istanbul, Marrakech, Bali...')}
                    className="w-full bg-transparent py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button type="submit" className="btn-primary px-7 py-3">
                  {t('common.search', 'Rechercher')}
                  <ArrowRight className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Trust strip */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, title: t('home.trust1Title'), desc: t('home.trust1Desc') },
            { icon: Globe2, title: t('home.trust2Title'), desc: t('home.trust2Desc') },
            { icon: Bot, title: t('home.trust3Title'), desc: t('home.trust3Desc') },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3 rounded-2xl border border-slate-200/70 bg-white/90 p-4 shadow-sm backdrop-blur">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-brand-cyan">
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-brand-navy">{item.title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="section-shell space-y-20 pb-8 pt-16">
        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorAlert message={error} onRetry={loadData} />
        ) : (
          <>
            {/* POPULAR DESTINATIONS */}
            <section>
              <div className="mb-8 flex items-end justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-cyan">
                    {t('home.popularDestinationsKicker', 'Inspirations')}
                  </span>
                  <h2 className="mt-1.5 font-display text-2xl font-extrabold text-brand-navy sm:text-3xl">
                    {t('home.popularDestinationsTitle', 'Destinations populaires')}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {t('home.featuredDestinationsSub')}
                  </p>
                </div>
                <Link to="/destinations" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-brand-cyan hover:text-brand-navy">
                  {t('common.viewAll')}
                  <ArrowRight className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
                </Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {destinations.map((dest, idx) => (
                  <div key={dest._id} className={idx === 0 ? 'animate-fade-up' : ''}>
                    <DestinationCard destination={dest} />
                  </div>
                ))}
              </div>
            </section>

            {/* RECOMMENDED HOTELS */}
            <section>
              <div className="mb-8 flex items-end justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-cyan">
                    {t('home.recommendedHotelsKicker', 'Sélection vérifiée')}
                  </span>
                  <h2 className="mt-1.5 font-display text-2xl font-extrabold text-brand-navy sm:text-3xl">
                    {t('home.recommendedHotelsTitle', 'Hôtels recommandés')}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {t('home.recommendedHotelsSub', 'Des adresses réelles à Hammamet, Djerba, Istanbul, Paris, Dubaï et ailleurs — tarifs par nuit en TND.')}
                  </p>
                </div>
                <Link to="/hotels" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-brand-cyan hover:text-brand-navy">
                  {t('home.allHotels', 'Tous les hôtels')}
                  <ArrowRight className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
                </Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {hotels.map((hotel) => (
                  <HotelCard key={hotel._id} hotel={hotel} />
                ))}
              </div>
            </section>

            {/* SPECIAL OFFERS */}
            <section className="rounded-3xl bg-gradient-to-br from-sky-50 via-white to-amber-50/40 p-5 sm:p-8">
              <div className="mb-8 flex items-end justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-cyan">
                    {t('home.offersKicker', 'Bons plans')}
                  </span>
                  <h2 className="mt-1.5 font-display text-2xl font-extrabold text-brand-navy sm:text-3xl">
                    {t('home.specialOffersTitle', 'Offres spéciales du moment')}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">{t('home.popularOffersSub')}</p>
                </div>
                <Link to="/offers" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-brand-cyan hover:text-brand-navy">
                  {t('common.viewAll')}
                  <ArrowRight className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
                </Link>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {offers.map((offer) => (
                  <OfferCard key={offer._id} offer={offer} />
                ))}
              </div>
            </section>

            {/* POPULAR FLIGHTS */}
            <section>
              <div className="mb-8 flex items-end justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-cyan">
                    {t('home.flightsKicker', 'Compagnies & liaisons')}
                  </span>
                  <h2 className="mt-1.5 font-display text-2xl font-extrabold text-brand-navy sm:text-3xl">
                    {t('home.popularFlightsTitle', 'Vols populaires')}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {t('home.popularFlightsSub', 'Horaires et tarifs indicatifs en TND — mode démonstration clairement identifié.')}
                  </p>
                </div>
                <Link to="/flights" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-brand-cyan hover:text-brand-navy">
                  {t('home.allFlights', 'Rechercher un vol')}
                  <ArrowRight className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
                </Link>
              </div>
              <div className="mb-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {t('home.flightsDemoBanner', 'Mode démonstration : ces vols ne sont pas des disponibilités réelles en direct. Ils sont stockés dans la base et clairement marqués « Démo ».')}
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {flights.map((f) => {
                  const airlineName = f.airlineId?.name || f.airlineId?.iataCode || '—';
                  return (
                    <Link
                      key={f._id}
                      to={`/flights?origin=${f.originCode}&destination=${f.destinationCode}&departureDate=${String(f.departureTime).slice(0, 10)}&passengers=1&cabinClass=${f.cabinClass}`}
                      className="card-surface group p-4 transition hover:-translate-y-1 hover:shadow-soft"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-lg bg-brand-navy px-2 py-1 text-[10px] font-extrabold text-white">
                          {f.airlineId?.iataCode || '✈'}
                        </span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          {t('common.demoBadge', 'Démo')}
                        </span>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-display text-lg font-extrabold text-brand-navy">{f.originCode}</p>
                          <p className="max-w-[90px] truncate text-[10px] text-slate-500">{getLocalized(f.originCity, language)}</p>
                        </div>
                        <div className="flex-1 text-center">
                          <Plane className="mx-auto h-3.5 w-3.5 rotate-90 text-brand-cyan" />
                          <p className="text-[10px] text-slate-400">{formatDuration(f.durationMinutes)}</p>
                        </div>
                        <div className="text-end">
                          <p className="font-display text-lg font-extrabold text-brand-navy">{f.destinationCode}</p>
                          <p className="max-w-[90px] truncate text-[10px] text-slate-500">{getLocalized(f.destinationCity, language)}</p>
                        </div>
                      </div>
                      <p className="mt-3 text-[11px] text-slate-500">
                        {airlineName} · {f.flightNumber}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatDate(f.departureTime, language)} · {formatTime(f.departureTime, language)}
                      </p>
                      <div className="mt-3 flex items-end justify-between border-t border-slate-100 pt-3">
                        <span className="text-[10px] text-slate-400">{cabinClassLabel(f.cabinClass, t)}</span>
                        <span className="font-display text-lg font-extrabold text-brand-navy group-hover:text-brand-cyan">
                          {formatCurrency(f.price, f.currency || 'TND', language)}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* EXPERIENCES */}
            <section>
              <div className="mb-8 flex items-end justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-cyan">
                    {t('home.experiencesKicker', 'À vivre sur place')}
                  </span>
                  <h2 className="mt-1.5 font-display text-2xl font-extrabold text-brand-navy sm:text-3xl">
                    {t('home.experiencesTitle', 'Meilleures expériences touristiques')}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {t('home.experiencesSub', 'Sites et incontournables tirés de nos destinations partenaires.')}
                  </p>
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {experiences.map((exp) => (
                  <Link
                    key={exp.id}
                    to={`/destinations/${exp.destination.slug}`}
                    className="group relative h-72 overflow-hidden rounded-2xl bg-brand-navy shadow-card"
                  >
                    <SmartImage
                      src={exp.image}
                      alt={exp.title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-brand-navy via-brand-navy/40 to-transparent" />
                    <div className="absolute start-4 top-4 flex items-center gap-1.5">
                      <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur">
                        {exp.region}
                      </span>
                    </div>
                    <div className="absolute bottom-4 end-4 start-4 text-white">
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-brand-amber">
                        <Sun className="h-3.5 w-3.5" /> {getLocalized(exp.destination.name, language)}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-extrabold leading-snug">{exp.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-200">{exp.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* REVIEWS */}
            <section className="rounded-3xl bg-brand-navy p-6 text-white sm:p-10">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-amber">
                    {t('home.reviewsKicker', 'Ils ont réservé avec nous')}
                  </span>
                  <h2 className="mt-1.5 font-display text-2xl font-extrabold sm:text-3xl">
                    {t('home.reviewsTitle', 'Avis de nos voyageurs')}
                  </h2>
                  <p className="mt-1.5 text-sm text-sky-100">
                    {averageRating
                      ? `${t('home.reviewsAverage', 'Note moyenne de nos hôtels')} : ${averageRating}/10`
                      : t('home.reviewsSub', 'Témoignages publiés par nos clients.')}
                  </p>
                </div>
                <div className="flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2.5 backdrop-blur">
                  <Award className="h-5 w-5 text-brand-amber" />
                  <div className="text-xs">
                    <p className="font-bold">{t('home.reviewsTrust', 'Avis vérifiés')}</p>
                    <p className="text-sky-200">{t('home.reviewsTrustSub', 'Publiés depuis un compte client')}</p>
                  </div>
                </div>
              </div>
              {reviews.length === 0 ? (
                <p className="text-sm text-sky-100">{t('home.noReviewsYet', 'Les premiers avis clients apparaîtront ici.')}</p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {reviews.slice(0, 6).map((r) => (
                    <div key={r._id} className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
                      <Quote className="h-5 w-5 text-brand-amber" />
                      <div className="mt-2 flex items-center gap-0.5">
                        {Array.from({ length: r.rating || 5 }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-brand-amber text-brand-amber" />
                        ))}
                      </div>
                      {r.title && <p className="mt-2 text-sm font-bold">{r.title}</p>}
                      <p className="mt-1.5 line-clamp-4 text-xs leading-relaxed text-sky-100">{r.comment}</p>
                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-sky-200">
                        <span className="font-bold text-white">{r.authorName || `${r.userId?.firstName || ''} ${r.userId?.lastName || ''}` || t('home.anonymousClient', 'Client YES INTERNET')}</span>
                        <span>{formatDate(r.createdAt, language)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* AI SPOTLIGHT */}
            <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-navy via-brand-navyLight to-brand-cyan p-8 text-white shadow-soft sm:p-12">
              <div className="grid items-center gap-8 lg:grid-cols-5">
                <div className="lg:col-span-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-brand-amber">
                    <Compass className="h-3.5 w-3.5" />
                    {t('home.aiSectionBadge')}
                  </span>
                  <h2 className="mt-4 font-display text-2xl font-extrabold sm:text-3xl">
                    {t('home.aiSectionTitle')}
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-sky-100 sm:text-base">
                    {t('home.aiSectionSub')}
                  </p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <Link to="/recommendations" className="btn-amber">
                      <Sparkles className="h-4 w-4" />
                      {t('home.tryRecommender')}
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        window.dispatchEvent(
                          new CustomEvent('yi:open-chat', {
                            detail: {
                              prompt:
                                language === 'en'
                                  ? 'I am looking for a hotel in Hammamet for 3 nights with a budget of 500 TND.'
                                  : language === 'ar'
                                  ? 'أبحث عن فندق في الحمامات لمدة 3 ليالٍ بميزانية 500 د.ت.'
                                  : 'Je cherche un hôtel à Hammamet pour 3 nuits avec un budget de 500 DT.',
                            },
                          })
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
                    >
                      <Bot className="h-4 w-4" />
                      {t('home.openChatbot')}
                    </button>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2">
                  {[
                    { icon: Bot, label: t('home.aiCard1Title', 'Chatbot ancré en base'), val: t('home.aiCard1Val', 'Zéro prix inventé') },
                    { icon: Globe2, label: t('home.aiCard2Title', '3 langues'), val: 'FR · EN · AR' },
                    { icon: Users, label: t('home.aiCard3Title', 'Budget & dates'), val: t('home.aiCard3Val', 'Conseils structurés') },
                    { icon: ShieldCheck, label: t('home.aiCard4Title', 'Paiement en TND'), val: t('home.aiCard4Val', 'Calculs cohérents') },
                  ].map((m) => (
                    <div key={m.label} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                      <m.icon className="h-4 w-4 text-brand-amber" />
                      <p className="mt-2 text-[11px] font-medium text-sky-200">{m.label}</p>
                      <p className="mt-0.5 font-display text-sm font-extrabold text-white">{m.val}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Reassurance band */}
            {featuredDest && (
              <section className="grid items-center gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:grid-cols-2 sm:p-8">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-cyan">
                    {t('home.reassuranceKicker', 'YES INTERNET – Smart Travel Agency')}
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-extrabold text-brand-navy">
                    {t('home.reassuranceTitle', 'Une agence digitale, des conseillers humains.')}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {t('home.reassuranceSub', 'Réservez vos hôtels et vols en ligne, échangez avec un agent pour vos séjours sur mesure et laissez notre assistant IA vous guider à chaque étape.')}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Link to="/hotels" className="btn-primary py-2">
                      <Hotel className="h-4 w-4" /> {t('nav.hotels', 'Hôtels')}
                    </Link>
                    <Link to="/flights" className="btn-secondary py-2">
                      <Plane className="h-4 w-4" /> {t('nav.flights', 'Vols')}
                    </Link>
                    <Link to="/contact" className="btn-secondary py-2">
                      {t('nav.contact')}
                    </Link>
                  </div>
                </div>
                <Link to={`/destinations/${featuredDest.slug}`} className="group relative h-56 overflow-hidden rounded-2xl">
                  <SmartImage src={featuredDest.coverImage} alt={getLocalized(featuredDest.name, language)} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-navy/80 to-transparent" />
                  <div className="absolute bottom-4 start-4 text-white">
                    <p className="text-[11px] font-semibold text-brand-amber">{getLocalized(featuredDest.country, language)}</p>
                    <p className="font-display text-xl font-extrabold">{getLocalized(featuredDest.name, language)}</p>
                  </div>
                </Link>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default HomePage;
