import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Compass,
  Hotel,
  MapPin,
  Star,
  Tag,
  Utensils,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { HotelCard } from '../../components/catalog/HotelCard.jsx';
import { OfferCard } from '../../components/catalog/OfferCard.jsx';
import { SmartImage } from '../../components/common/SmartImage.jsx';
import { ErrorAlert, Spinner } from '../../components/common/UI.jsx';
import { MapView } from '../../components/map/MapView.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { catalogService } from '../../services/api.js';
import { formatCurrency, getLocalized } from '../../utils/format.js';

export const DestinationDetailPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await catalogService.getDestination(slug);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [load]);

  const markers = useMemo(() => {
    if (!data) return [];
    const d = data.destination;
    const list = [];
    if (typeof d.latitude === 'number' && typeof d.longitude === 'number') {
      list.push({
        id: 'destination',
        lat: d.latitude,
        lng: d.longitude,
        title: getLocalized(d.name, language),
        subtitle: getLocalized(d.country, language),
        image: d.coverImage,
        zoom: 12,
      });
    }
    (d.attractions || []).forEach((a, idx) => {
      list.push({
        id: `attraction-${idx}`,
        lat: a.latitude,
        lng: a.longitude,
        title: getLocalized(a.name, language),
        subtitle: getLocalized(a.description, language),
      });
    });
    (data.hotels || []).forEach((h) => {
      if (typeof h.latitude !== 'number' || typeof h.longitude !== 'number') return;
      list.push({
        id: `hotel-${h._id}`,
        lat: h.latitude,
        lng: h.longitude,
        title: getLocalized(h.name, language),
        subtitle: `${h.starRating}★ · ${h.address}`,
        address: h.address,
        image: h.coverImage || h.images?.[0]?.url,
        price: `${formatCurrency(h.pricePerNight, h.currency || 'TND', language)} / ${t('hotels.night', 'nuit')}`,
        href: `/hotels/${h.slug || h._id}`,
        linkLabel: t('common.viewDetails', 'Voir la détails'),
      });
    });
    return list;
  }, [data, language, t]);

  if (loading) return <div className="section-shell py-16"><Spinner /></div>;
  if (error || !data?.destination) {
    return (
      <div className="section-shell py-16">
        <ErrorAlert message={error || t('common.error')} onRetry={load} />
        <Link to="/destinations" className="btn-secondary mt-5">
          <ArrowLeft className="h-4 w-4" /> {t('nav.destinations')}
        </Link>
      </div>
    );
  }

  const d = data.destination;
  const name = getLocalized(d.name, language);
  const country = getLocalized(d.country, language);
  const description = getLocalized(d.description, language);
  const gallery = Array.from(new Set([d.coverImage, ...(d.gallery || [])].filter(Boolean)));
  const coords = typeof d.latitude === 'number' && typeof d.longitude === 'number'
    ? `${d.latitude.toFixed(4)}, ${d.longitude.toFixed(4)}`
    : null;
  const hotels = data.hotels || [];
  const offers = data.offers || [];

  return (
    <div className="bg-brand-surface pb-16">
      {/* Hero */}
      <section className="relative h-[360px] overflow-hidden bg-brand-navy sm:h-[420px]">
        <SmartImage src={d.coverImage} alt={name} className="h-full w-full object-cover opacity-75" loading="eager" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-navy via-brand-navy/50 to-brand-navy/20" />
        <div className="section-shell absolute inset-x-0 bottom-0 pb-8 text-white">
          <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-xs font-medium text-sky-100">
            <Link to="/" className="hover:text-white">{t('nav.home')}</Link>
            <ChevronRight className="h-3 w-3" />
            <Link to="/destinations" className="hover:text-white">{t('nav.destinations')}</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-white">{name}</span>
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              {t(`regions.${d.region}`, d.region)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              <MapPin className="h-3 w-3 text-brand-amber" /> {country}
            </span>
            {d.isFeatured && (
              <span className="rounded-full bg-brand-amber px-3 py-1 text-xs font-bold text-brand-navy">
                {t('hotels.featured', 'Coup de cœur')}
              </span>
            )}
          </div>
          <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">{name}</h1>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-sky-100">
            <span className="inline-flex items-center gap-1.5">
              <Hotel className="h-4 w-4 text-brand-amber" /> {hotels.length} {t('hotels.title', 'hôtels')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Tag className="h-4 w-4 text-brand-amber" /> {offers.length} {t('nav.offers', 'offres').toLowerCase()}
            </span>
            {hotels.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-brand-amber text-brand-amber" />
                {t('hotels.fromPrice', 'À partir de')}{' '}
                {formatCurrency(Math.min(...hotels.map((h) => h.pricePerNight || 0)), 'TND', language)} / {t('hotels.night', 'nuit')}
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="section-shell pt-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <div className="card-surface p-6">
              <div className="flex flex-wrap items-center gap-2">
                {d.tags?.map((tag) => (
                  <span key={tag} className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-brand-cyan">
                    {t(`tags.${tag}`, tag)}
                  </span>
                ))}
              </div>
              <h2 className="mt-3 font-display text-xl font-extrabold text-brand-navy">
                {t('destinationsPage.about', 'Découvrir')} {name}
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">{description}</p>

              {(d.highlights || []).length > 0 && (
                <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                  {d.highlights.map((h, idx) => (
                    <li key={idx} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs font-medium text-slate-700">
                      <Compass className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-cyan" />
                      {getLocalized(h, language)}
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-5 flex flex-wrap gap-2">
                <Link to={`/hotels?destinationId=${d._id}`} className="btn-primary py-2">
                  <Hotel className="h-4 w-4" />
                  {t('destinationsPage.seeHotels', 'Voir les hôtels')}
                </Link>
                <Link to={`/offers?destinationId=${d._id}`} className="btn-secondary py-2">
                  <Tag className="h-4 w-4" />
                  {t('destinationsPage.seeOffers', 'Voir les séjours')}
                </Link>
              </div>
            </div>

            {gallery.length > 1 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {gallery.map((url, idx) => (
                  <SmartImage
                    key={idx}
                    src={url}
                    alt={`${name} ${idx + 1}`}
                    className="h-52 w-full rounded-2xl object-cover shadow-card"
                  />
                ))}
              </div>
            )}

            {/* Hotels */}
            <div>
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-brand-navy">
                    {t('destinationsPage.hotelsTitle', 'Hôtels dans cette destination')}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {hotels.length} {t('hotels.resultsCount', 'hôtel(s) disponible(s)')} · {t('hotels.pricesInTnd', 'Tarifs en TND par nuit')}
                  </p>
                </div>
                <Link to={`/hotels?destinationId=${d._id}`} className="text-xs font-bold text-brand-cyan hover:underline">
                  {t('common.viewAll')}
                </Link>
              </div>
              {hotels.length === 0 ? (
                <div className="card-surface p-6 text-sm text-slate-500">
                  {t('destinationsPage.noHotels', 'Aucun hôtel référencé pour le moment.')}
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2">
                  {hotels.map((h) => (
                    <HotelCard key={h._id} hotel={{ ...h, destinationId: { _id: d._id, name: d.name, country: d.country, slug: d.slug } }} compact />
                  ))}
                </div>
              )}
            </div>

            {/* Offers */}
            {offers.length > 0 && (
              <div>
                <div className="mb-4 flex items-end justify-between gap-3">
                  <h2 className="font-display text-xl font-extrabold text-brand-navy">
                    {t('destinationsPage.offersTitle', 'Séjours et offres')}
                  </h2>
                  <Link to={`/offers?destinationId=${d._id}`} className="text-xs font-bold text-brand-cyan hover:underline">
                    {t('common.viewAll')}
                  </Link>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  {offers.map((o) => (
                    <OfferCard key={o._id} offer={{ ...o, destinationId: { _id: d._id, name: d.name, country: d.country, coverImage: d.coverImage } }} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Aside */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="card-surface overflow-hidden p-2">
              <MapView
                markers={markers}
                center={typeof d.latitude === 'number' ? [d.latitude, d.longitude] : undefined}
                zoom={11}
                height="h-80"
                scrollWheelZoom
              />
            </div>
            <div className="card-surface space-y-3 p-5 text-xs">
              <h3 className="font-display text-sm font-extrabold text-brand-navy">
                {t('destinationsPage.infoTitle', 'Informations pratiques')}
              </h3>
              <div className="flex items-start gap-2 text-slate-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan" />
                <span>
                  {coords
                    ? `${t('hotels.coordinates', 'Coordonnées GPS')} : ${coords}`
                    : t('hotels.coordinatesMissing', 'Coordonnées GPS non renseignées')}
                </span>
              </div>
              <div className="flex items-start gap-2 text-slate-600">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan" />
                <span>
                  {t('destinationsPage.bestSeason', 'Meilleure saison')} :{' '}
                  {t(`seasons.${d.bestSeason || 'year_round'}`, d.bestSeason || 'year_round')}
                </span>
              </div>
              <div className="flex items-start gap-2 text-slate-600">
                <Star className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan" />
                <span>
                  {hotels.length} {t('hotels.title', 'hôtels')} · {offers.length} {t('nav.offers', 'offres').toLowerCase()}
                </span>
              </div>
            </div>

            {(d.attractions || []).length > 0 && (
              <div className="card-surface p-5">
                <h3 className="font-display text-sm font-extrabold text-brand-navy">
                  {t('destinationsPage.attractionsTitle', 'Sites touristiques à ne pas manquer')}
                </h3>
                <div className="mt-3 space-y-3">
                  {d.attractions.map((a, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-sky-50 font-bold text-brand-cyan">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="font-bold text-brand-navy">{getLocalized(a.name, language)}</p>
                        <p className="mt-0.5 text-slate-500">{getLocalized(a.description, language)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(data.nearbyDestinations || []).length > 0 && (
              <div className="card-surface p-5">
                <h3 className="font-display text-sm font-extrabold text-brand-navy">
                  {t('hotels.nearbyDestinations', 'Destinations à proximité')}
                </h3>
                <div className="mt-3 space-y-2">
                  {data.nearbyDestinations.map((n) => (
                    <Link
                      key={n._id}
                      to={`/destinations/${n.slug}`}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-2 text-xs transition hover:border-brand-cyan hover:bg-sky-50/40"
                    >
                      <SmartImage src={n.coverImage} alt="" className="h-10 w-10 rounded-lg object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold text-brand-navy">{getLocalized(n.name, language)}</span>
                        <span className="text-slate-500">{getLocalized(n.country, language)}</span>
                      </span>
                      <span className="font-bold text-brand-cyan">{n.distanceKm} km</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};

export default DestinationDetailPage;
