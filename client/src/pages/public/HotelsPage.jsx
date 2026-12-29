import {
  Building2,
  Filter,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { HotelCard } from '../../components/catalog/HotelCard.jsx';
import { EmptyState, ErrorAlert, Spinner } from '../../components/common/UI.jsx';
import { MapView } from '../../components/map/MapView.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { catalogService, hotelService } from '../../services/api.js';
import { AMENITY_KEYS, addDaysISO, formatCurrency, getLocalized, todayISO } from '../../utils/format.js';

const AMENITY_OPTIONS = ['wifi', 'pool', 'breakfast', 'air_conditioning', 'spa', 'parking', 'restaurant', 'gym', 'beach_front'];

export const HotelsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [destinations, setDestinations] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [stay, setStay] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showMap, setShowMap] = useState(true);

  const [form, setForm] = useState({
    destinationId: searchParams.get('destinationId') || '',
    city: searchParams.get('city') || '',
    checkIn: searchParams.get('checkIn') || addDaysISO(new Date(), 7),
    checkOut: searchParams.get('checkOut') || addDaysISO(new Date(), 10),
    guests: searchParams.get('guests') || '2',
    rooms: searchParams.get('rooms') || '1',
  });
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    stars: (searchParams.get('stars') || '').split(',').filter(Boolean),
    amenities: (searchParams.get('amenities') || '').split(',').filter(Boolean),
    minRating: searchParams.get('minRating') || '',
    sort: searchParams.get('sort') || 'featured',
  });
  const [page, setPage] = useState(1);

  useEffect(() => {
    catalogService
      .listDestinations({ limit: 100 })
      .then((res) => setDestinations(res.data || []))
      .catch(() => {});
  }, []);

  const applied = useMemo(() => {
    const p = new URLSearchParams(searchParams);
    return {
      destinationId: p.get('destinationId') || '',
      city: p.get('city') || '',
      checkIn: p.get('checkIn') || '',
      checkOut: p.get('checkOut') || '',
      guests: p.get('guests') || '2',
      rooms: p.get('rooms') || '1',
      search: p.get('search') || '',
      minPrice: p.get('minPrice') || '',
      maxPrice: p.get('maxPrice') || '',
      stars: p.get('stars') || '',
      amenities: p.get('amenities') || '',
      minRating: p.get('minRating') || '',
      sort: p.get('sort') || 'featured',
    };
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    hotelService
      .list({
        destinationId: applied.destinationId || undefined,
        city: applied.city || undefined,
        checkIn: applied.checkIn || undefined,
        checkOut: applied.checkOut || undefined,
        guests: applied.guests || undefined,
        rooms: applied.rooms || undefined,
        search: applied.search || undefined,
        minPrice: applied.minPrice || undefined,
        maxPrice: applied.maxPrice || undefined,
        stars: applied.stars || undefined,
        amenities: applied.amenities || undefined,
        minRating: applied.minRating || undefined,
        sort: applied.sort || 'featured',
        page,
        limit: 9,
      })
      .then((res) => {
        if (!active) return;
        setHotels(res.data || []);
        setPagination(res.pagination || null);
        setStay(res.stay || null);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applied, page]);

  const applySearch = (e) => {
    e?.preventDefault();
    const p = new URLSearchParams();
    Object.entries(form).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null) p.set(k, String(v));
    });
    Object.entries(filters).forEach(([k, v]) => {
      if (Array.isArray(v)) {
        if (v.length) p.set(k, v.join(','));
      } else if (v) {
        p.set(k, String(v));
      }
    });
    setPage(1);
    setSearchParams(p);
  };

  const applyFilters = (nextFilters = filters, nextPage = 1) => {
    setFilters(nextFilters);
    const p = new URLSearchParams();
    Object.entries(form).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null) p.set(k, String(v));
    });
    Object.entries(nextFilters).forEach(([k, v]) => {
      if (Array.isArray(v)) {
        if (v.length) p.set(k, v.join(','));
      } else if (v) {
        p.set(k, String(v));
      }
    });
    setPage(nextPage);
    setSearchParams(p);
  };

  const resetAll = () => {
    const defaults = {
      destinationId: '',
      city: '',
      checkIn: addDaysISO(new Date(), 7),
      checkOut: addDaysISO(new Date(), 10),
      guests: '2',
      rooms: '1',
    };
    const f = { search: '', minPrice: '', maxPrice: '', stars: [], amenities: [], minRating: '', sort: 'featured' };
    setForm(defaults);
    setFilters(f);
    setPage(1);
    setSearchParams({});
  };

  const toggleArrayFilter = (key, value) => {
    const current = filters[key] || [];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    applyFilters({ ...filters, [key]: next }, 1);
  };

  const searchQueryString = useMemo(() => {
    const p = new URLSearchParams();
    if (form.checkIn) p.set('checkIn', form.checkIn);
    if (form.checkOut) p.set('checkOut', form.checkOut);
    p.set('guests', form.guests || '2');
    p.set('rooms', form.rooms || '1');
    return p.toString();
  }, [form.checkIn, form.checkOut, form.guests, form.rooms]);

  const selectedDestination = destinations.find((d) => String(d._id) === String(form.destinationId || applied.destinationId));

  const mapMarkers = useMemo(() => {
    const list = hotels
      .filter((h) => typeof h.latitude === 'number' && typeof h.longitude === 'number')
      .map((h) => ({
        id: h._id,
        lat: h.latitude,
        lng: h.longitude,
        title: getLocalized(h.name, language),
        subtitle: `${h.starRating}★ · ${getLocalized(h.destinationId?.name, language)}`,
        address: h.address,
        image: h.coverImage || h.images?.[0]?.url,
        price: `${formatCurrency(h.lowestAvailablePrice ?? h.pricePerNight, h.currency || 'TND', language)} / ${t('hotels.night', 'nuit')}`,
        href: `/hotels/${h.slug || h._id}${searchQueryString ? `?${searchQueryString}` : ''}`,
        coords: `${h.latitude.toFixed(4)}, ${h.longitude.toFixed(4)}`,
      }));
    if (selectedDestination && typeof selectedDestination.latitude === 'number' && typeof selectedDestination.longitude === 'number') {
      list.unshift({
        id: `dest-${selectedDestination._id}`,
        lat: selectedDestination.latitude,
        lng: selectedDestination.longitude,
        title: getLocalized(selectedDestination.name, language),
        subtitle: t('hotels.destinationCenter', 'Centre de la destination'),
        image: selectedDestination.coverImage,
        href: `/destinations/${selectedDestination.slug}`,
        linkLabel: t('hotels.discoverDestination', 'Découvrir la destination'),
      });
    }
    return list;
  }, [hotels, language, selectedDestination, searchQueryString, t]);

  const mapCenter = selectedDestination?.latitude
    ? [selectedDestination.latitude, selectedDestination.longitude]
    : hotels[0]?.latitude
    ? [hotels[0].latitude, hotels[0].longitude]
    : [36.4, 10.3];

  return (
    <div className="min-h-screen bg-brand-surface">
      {/* Header band */}
      <section className="relative overflow-hidden bg-brand-navy py-12 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{
            backgroundImage:
              'url(https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1800&q=80)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-navy via-brand-navy/90 to-brand-cyan/60" />
        <div className="section-shell relative">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-brand-amber">
            <Building2 className="h-3.5 w-3.5" />
            {t('hotels.heroBadge', 'Hôtels vérifiés · Prix en dinars tunisiens')}
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
            {t('hotels.title', 'Trouvez votre hôtel idéal')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-sky-100 sm:text-base">
            {t('hotels.subtitle', 'Recherchez par destination, dates et nombre de voyageurs. Tarifs affichés en TND, disponibilités réelles issues de notre base.')}
          </p>
        </div>
      </section>

      <div className="section-shell -mt-7 relative z-10">
        <form onSubmit={applySearch} className="card-surface grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="sm:col-span-2 lg:col-span-2">
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
              {t('hotels.destination', 'Destination')}
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-brand-cyan" />
              <select
                className="input-field ps-9"
                value={form.destinationId}
                onChange={(e) => setForm({ ...form, destinationId: e.target.value, city: '' })}
              >
                <option value="">{t('hotels.allDestinations', 'Toutes les destinations')}</option>
                {destinations.map((d) => (
                  <option key={d._id} value={d._id}>
                    {getLocalized(d.name, language)} — {getLocalized(d.country, language)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
              {t('hotels.checkIn', 'Arrivée')}
            </label>
            <input
              type="date"
              min={todayISO()}
              className="input-field"
              value={form.checkIn}
              onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
              {t('hotels.checkOut', 'Départ')}
            </label>
            <input
              type="date"
              min={form.checkIn || todayISO()}
              className="input-field"
              value={form.checkOut}
              onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {t('hotels.guests', 'Voyageurs')}
              </label>
              <input
                type="number"
                min="1"
                max="20"
                className="input-field"
                value={form.guests}
                onChange={(e) => setForm({ ...form, guests: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {t('hotels.roomsLabel', 'Chambres')}
              </label>
              <input
                type="number"
                min="1"
                max="10"
                className="input-field"
                value={form.rooms}
                onChange={(e) => setForm({ ...form, rooms: e.target.value })}
              />
            </div>
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary w-full">
              <Search className="h-4 w-4" />
              {t('common.search', 'Rechercher')}
            </button>
          </div>
        </form>
      </div>

      <div className="section-shell py-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold text-brand-navy">
              {hotels.length} {t('hotels.resultsCount', 'hôtel(s) disponible(s)')}
            </h2>
            {stay?.checkIn && stay?.checkOut && stay?.nights ? (
              <p className="mt-1 text-xs text-slate-500">
                {t('hotels.staySummary', 'Séjour')} : {stay.checkIn} → {stay.checkOut} · {stay.nights}{' '}
                {t('hotels.nights', 'nuits')} · {stay.guests} {t('hotels.guestsShort', 'pers.')} · {stay.rooms}{' '}
                {t('hotels.rooms', 'chambre(s)')}
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                {t('hotels.selectDatesHint', 'Sélectionnez vos dates pour obtenir les disponibilités et le total automatique.')}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="btn-secondary py-2 lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              {t('common.filter', 'Filtrer')}
            </button>
            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              className={`btn-secondary py-2 ${showMap ? 'border-brand-cyan text-brand-cyan' : ''}`}
            >
              <MapIcon className="h-4 w-4" />
              {showMap ? t('hotels.hideMap', 'Masquer la carte') : t('hotels.showMap', 'Afficher la carte')}
            </button>
            <select
              value={filters.sort}
              onChange={(e) => applyFilters({ ...filters, sort: e.target.value }, 1)}
              className="input-field w-auto py-2 text-xs font-semibold"
            >
              <option value="featured">{t('hotels.sortFeatured', 'Sélection')}</option>
              <option value="price_asc">{t('hotels.sortPriceAsc', 'Prix croissant')}</option>
              <option value="price_desc">{t('hotels.sortPriceDesc', 'Prix décroissant')}</option>
              <option value="rating_desc">{t('hotels.sortRating', 'Mieux notés')}</option>
              <option value="stars_desc">{t('hotels.sortStars', 'Plus d’étoiles')}</option>
            </select>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Filters */}
          <aside className={`${showFilters ? 'block' : 'hidden'} lg:col-span-3 lg:block`}>
            <div className="card-surface sticky top-24 space-y-5 p-5">
              <div className="flex items-center justify-between">
                <h3 className="inline-flex items-center gap-2 font-display text-sm font-bold text-brand-navy">
                  <Filter className="h-4 w-4 text-brand-cyan" />
                  {t('hotels.filters', 'Filtres')}
                </h3>
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-brand-navy"
                >
                  <RotateCcw className="h-3 w-3" />
                  {t('common.reset', 'Réinitialiser')}
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  {t('hotels.hotelName', 'Nom de l’hôtel ou quartier')}
                </label>
                <input
                  className="input-field py-2"
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applySearch(e);
                  }}
                  placeholder={t('hotels.searchPlaceholder', 'Ex : La Badira, Marina...')}
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-600">
                  {t('hotels.budgetPerNight', 'Budget par nuit (TND)')}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    className="input-field py-2"
                    placeholder={t('hotels.min', 'Min')}
                    value={filters.minPrice}
                    onChange={(e) => applyFilters({ ...filters, minPrice: e.target.value }, 1)}
                  />
                  <input
                    type="number"
                    min="0"
                    className="input-field py-2"
                    placeholder={t('hotels.max', 'Max')}
                    value={filters.maxPrice}
                    onChange={(e) => applyFilters({ ...filters, maxPrice: e.target.value }, 1)}
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-600">{t('hotels.starsLabel', 'Étoiles')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {[3, 4, 5].map((s) => {
                    const active = filters.stars.includes(String(s));
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleArrayFilter('stars', String(s))}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                          active
                            ? 'border-brand-cyan bg-sky-50 text-brand-cyan'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {s} <Star className="h-3 w-3 fill-brand-amber text-brand-amber" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  {t('hotels.minRating', 'Note minimale')}
                </label>
                <select
                  className="input-field py-2"
                  value={filters.minRating}
                  onChange={(e) => applyFilters({ ...filters, minRating: e.target.value }, 1)}
                >
                  <option value="">{t('hotels.anyRating', 'Toutes les notes')}</option>
                  <option value="8">8+ {t('hotels.veryGood', 'Très bien')}</option>
                  <option value="8.5">8,5+ {t('hotels.excellent', 'Excellent')}</option>
                  <option value="9">9+ {t('hotels.exceptional', 'Exceptionnel')}</option>
                </select>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-600">{t('hotels.amenities', 'Équipements')}</p>
                <div className="space-y-1.5">
                  {AMENITY_OPTIONS.map((a) => (
                    <label key={a} className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 rounded border-slate-300 text-brand-cyan focus:ring-brand-sky"
                        checked={filters.amenities.includes(a)}
                        onChange={() => toggleArrayFilter('amenities', a)}
                      />
                      {AMENITY_KEYS.includes(a) ? t(`amenities.${a}`, a.replace(/_/g, ' ')) : a}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Results */}
          <div className={`${showMap ? 'lg:col-span-5' : 'lg:col-span-9'} space-y-5`}>
            {loading ? (
              <Spinner />
            ) : error ? (
              <ErrorAlert message={error} onRetry={() => applySearch()} />
            ) : hotels.length === 0 ? (
              <EmptyState
                icon={Building2}
                title={t('hotels.emptyTitle', 'Aucun hôtel ne correspond à votre recherche')}
                description={t('hotels.emptyDesc', 'Essayez d’élargir vos dates, votre budget ou vos filtres.')}
                action={
                  <button type="button" onClick={resetAll} className="btn-secondary">
                    {t('common.reset', 'Réinitialiser')}
                  </button>
                }
              />
            ) : (
              <>
                <div className={`grid gap-5 ${showMap ? 'xl:grid-cols-1' : 'sm:grid-cols-2 xl:grid-cols-3'}`}>
                  {hotels.map((hotel) => (
                    <HotelCard
                      key={hotel._id}
                      hotel={hotel}
                      searchQuery={searchQueryString}
                    />
                  ))}
                </div>
                {pagination && pagination.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      disabled={!pagination.hasPrev}
                      onClick={() => setPage((p) => p - 1)}
                      className="btn-secondary py-2"
                    >
                      {t('common.previous', 'Précédent')}
                    </button>
                    <span className="text-sm font-semibold text-slate-600">
                      {pagination.page} / {pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={!pagination.hasNext}
                      onClick={() => setPage((p) => p + 1)}
                      className="btn-secondary py-2"
                    >
                      {t('common.next', 'Suivant')}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Map */}
          {showMap && (
            <div className="lg:col-span-4">
              <div className="sticky top-24 space-y-3">
                <div className="card-surface overflow-hidden p-2">
                  <MapView
                    markers={mapMarkers}
                    center={mapCenter}
                    zoom={11}
                    height="h-[480px]"
                    scrollWheelZoom
                  />
                </div>
                <p className="rounded-xl bg-sky-50 px-3 py-2 text-[11px] font-medium text-brand-navy">
                  <MapPin className="me-1 inline h-3 w-3 text-brand-cyan" />
                  {t('hotels.mapNote', 'Carte interactive OpenStreetMap : cliquez sur les marqueurs pour voir les hôtels et ouvrir leur fiche.')}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HotelsPage;
