import { Compass, Map as MapIcon, MapPin, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { DestinationCard } from '../../components/catalog/DestinationCard.jsx';
import { EmptyState, ErrorAlert, Spinner } from '../../components/common/UI.jsx';
import { MapView } from '../../components/map/MapView.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import { catalogService } from '../../services/api.js';
import { formatCurrency, getLocalized } from '../../utils/format.js';

const REGIONS = ['north_africa', 'europe', 'middle_east', 'asia', 'americas', 'indian_ocean'];

export const DestinationsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [region, setRegion] = useState(searchParams.get('region') || '');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showMap, setShowMap] = useState(false);
  const debouncedSearch = useDebounce(search, 300);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await catalogService.listDestinations({
        search: debouncedSearch || undefined,
        region: region || undefined,
        limit: 40,
      });
      setItems(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [debouncedSearch, region]);

  const markers = useMemo(
    () =>
      items
        .filter((d) => typeof d.latitude === 'number' && typeof d.longitude === 'number')
        .map((d) => ({
          id: d._id,
          lat: d.latitude,
          lng: d.longitude,
          title: getLocalized(d.name, language),
          subtitle: `${getLocalized(d.country, language)} · ${d.hotelCount || 0} ${t('hotels.title', 'hôtels')}`,
          image: d.coverImage,
          price: d.hotelStartingPrice
            ? `${formatCurrency(d.hotelStartingPrice, 'TND', language)} / ${t('hotels.night', 'nuit')}`
            : null,
          href: `/destinations/${d.slug}`,
          linkLabel: t('hotels.discoverDestination', 'Découvrir la destination'),
        })),
    [items, language, t]
  );

  return (
    <div className="min-h-screen bg-brand-surface">
      <section className="relative overflow-hidden bg-brand-navy py-14 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{
            backgroundImage:
              'url(https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1800&q=80)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-navy via-brand-navy/90 to-brand-cyan/50" />
        <div className="section-shell relative">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-brand-amber">
            <Compass className="h-3.5 w-3.5" />
            {t('destinationsPage.badge', 'Inspirations · 17 destinations')}
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
            {t('nav.destinations')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-sky-100 sm:text-base">
            {t('home.featuredDestinationsSub')}
          </p>
        </div>
      </section>

      <div className="section-shell -mt-7 relative z-10 pb-16">
        <div className="card-surface mb-8 flex flex-col gap-3 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('home.searchPlaceholder')}
              className="input-field ps-10"
            />
          </div>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="input-field sm:w-56"
          >
            <option value="">{t('common.all')} — {t('offers.region')}</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {t(`regions.${r}`)}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => setShowMap((v) => !v)} className="btn-secondary whitespace-nowrap">
            <MapIcon className="h-4 w-4" />
            {showMap ? t('hotels.hideMap', 'Masquer la carte') : t('hotels.showMap', 'Afficher la carte')}
          </button>
        </div>

        {showMap && markers.length > 0 && (
          <div className="card-surface mb-8 p-2">
            <MapView markers={markers} height="h-[420px]" scrollWheelZoom />
          </div>
        )}

        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorAlert message={error} onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState icon={MapPin} title={t('common.noResults')} />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((dest) => (
              <DestinationCard key={dest._id} destination={dest} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
