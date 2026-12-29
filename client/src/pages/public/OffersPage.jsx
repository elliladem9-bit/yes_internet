import { Compass, RotateCcw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { OfferCard } from '../../components/catalog/OfferCard.jsx';
import { EmptyState, ErrorAlert, Spinner } from '../../components/common/UI.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import { catalogService } from '../../services/api.js';

const CATEGORIES = ['package', 'weekend', 'honeymoon', 'family', 'adventure', 'luxury', 'cultural', 'beach'];
const REGIONS = ['north_africa', 'europe', 'middle_east', 'asia', 'americas', 'indian_ocean'];

export const OffersPage = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [region, setRegion] = useState(searchParams.get('region') || '');
  const [destinationId, setDestinationId] = useState(searchParams.get('destinationId') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sort, setSort] = useState('featured');
  const [page, setPage] = useState(1);

  const [offers, setOffers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const debouncedSearch = useDebounce(search, 300);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await catalogService.listOffers({
        search: debouncedSearch || undefined,
        category: category || undefined,
        region: region || undefined,
        destinationId: destinationId || undefined,
        maxPrice: maxPrice || undefined,
        onlyAvailable: onlyAvailable ? 'true' : undefined,
        sort,
        page,
        limit: 9,
      });
      setOffers(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [debouncedSearch, category, region, destinationId, maxPrice, onlyAvailable, sort, page]);

  const resetFilters = () => {
    setSearch('');
    setCategory('');
    setRegion('');
    setDestinationId('');
    setMaxPrice('');
    setOnlyAvailable(false);
    setSort('featured');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-extrabold text-brand-navy">{t('offers.title')}</h1>
        <p className="mt-1.5 text-sm text-slate-600">{t('offers.subtitle')}</p>
      </div>

      {/* Filters */}
      <div className="card-surface mb-8 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute start-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t('home.searchPlaceholder')}
              className="input-field ps-10"
            />
          </div>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="">{t('common.all')} — {t('offers.category')}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`categories.${c}`)}
              </option>
            ))}
          </select>
          <select
            value={region}
            onChange={(e) => {
              setRegion(e.target.value);
              setDestinationId('');
              setPage(1);
            }}
            className="input-field"
          >
            <option value="">{t('common.all')} — {t('offers.region')}</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {t(`regions.${r}`)}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            placeholder={t('offers.maxPrice')}
            className="input-field"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => {
                setOnlyAvailable(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-slate-300 text-brand-cyan focus:ring-brand-sky"
            />
            {t('offers.onlyAvailable')}
          </label>

          <div className="flex items-center gap-3">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="featured">{t('offers.sortFeatured')}</option>
              <option value="price_asc">{t('offers.sortPriceAsc')}</option>
              <option value="price_desc">{t('offers.sortPriceDesc')}</option>
              <option value="duration_asc">{t('offers.sortDurationAsc')}</option>
              <option value="departure_asc">{t('offers.sortDepartureAsc')}</option>
            </select>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-brand-navy"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t('common.reset')}
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorAlert message={error} onRetry={load} />
      ) : offers.length === 0 ? (
        <EmptyState
          icon={Compass}
          title={t('common.noResults')}
          action={
            <button type="button" onClick={resetFilters} className="btn-secondary">
              {t('common.reset')}
            </button>
          }
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer) => (
              <OfferCard key={offer._id} offer={offer} />
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={!pagination.hasPrev}
                onClick={() => setPage((p) => p - 1)}
                className="btn-secondary py-2"
              >
                {t('common.previous')}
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
                {t('common.next')}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
