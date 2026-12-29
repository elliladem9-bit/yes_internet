import { MapPin, Star, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { AMENITY_KEYS, formatCurrency, formatNumberLocalized, getLocalized } from '../../utils/format.js';
import { SmartImage } from '../common/SmartImage.jsx';

export const HotelCard = ({ hotel, searchQuery = '', compact = false }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const name = getLocalized(hotel.name, language);
  const destinationName = hotel.destinationId ? getLocalized(hotel.destinationId.name, language) : '';
  const country = hotel.destinationId ? getLocalized(hotel.destinationId.country, language) : '';
  const price = hotel.lowestAvailablePrice ?? hotel.pricePerNight;
  const currency = hotel.currency || 'TND';
  const query = searchQuery ? `?${searchQuery}` : '';
  const topAmenities = (hotel.amenities || []).slice(0, 4);
  const rating = Number(hotel.guestRating || 0);

  return (
    <Link
      to={`/hotels/${hotel.slug || hotel._id}${query}`}
      className="card-surface group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-soft"
    >
      <div className={`relative overflow-hidden bg-slate-200 ${compact ? 'h-44' : 'h-56'}`}>
        <SmartImage
          src={hotel.coverImage || hotel.images?.[0]?.url}
          alt={name}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-navy/70 via-transparent to-transparent" />
        <div className="absolute start-3 top-3 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-brand-navy shadow-sm">
            {Array.from({ length: hotel.starRating || 0 }).map((_, i) => (
              <Star key={i} className="h-3 w-3 fill-brand-amber text-brand-amber" />
            ))}
          </span>
          {hotel.isFeatured && (
            <span className="rounded-full bg-brand-amber px-2.5 py-1 text-[11px] font-bold text-brand-navy">
              {t('hotels.featured', 'Coup de cœur')}
            </span>
          )}
        </div>
        <div className="absolute bottom-3 start-3 flex items-center gap-1.5 text-xs font-semibold text-white">
          <MapPin className="h-3.5 w-3.5 text-brand-amber" />
          <span>
            {destinationName}
            {country ? `, ${country}` : ''}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 font-display text-base font-bold text-brand-navy transition group-hover:text-brand-cyan">
            {name}
          </h3>
          {rating > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-brand-navy px-2 py-1 text-xs font-extrabold text-white">
              {formatNumberLocalized(rating, 'en')}
            </span>
          )}
        </div>
        <p className="mt-1 flex items-start gap-1 text-xs text-slate-500">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-cyan" />
          <span className="line-clamp-1">{hotel.address}</span>
        </p>

        {topAmenities.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {topAmenities.map((a) => (
              <span
                key={a}
                className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
              >
                {AMENITY_KEYS.includes(a)
                  ? t(`amenities.${a}`, a.replace(/_/g, ' '))
                  : a.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        )}

        <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-500">
          {hotel.reviewCount > 0 && (
            <span>
              {hotel.reviewCount} {t('hotels.reviews', 'avis')}
            </span>
          )}
          {hotel.roomsCount ? (
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3" />
              {hotel.roomsCount} {t('hotels.roomTypes', 'types de chambres')}
            </span>
          ) : null}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="font-display text-xl font-extrabold text-brand-navy">
              {formatCurrency(price, currency, language)}
            </p>
            <p className="text-[11px] font-medium text-slate-400">
              {t('hotels.perNight', 'par nuit')}
            </p>
            {hotel.estimatedTotal ? (
              <p className="mt-1 text-[11px] font-semibold text-brand-cyan">
                {t('hotels.estimatedTotal', 'Total estimé')} :{' '}
                {formatCurrency(hotel.estimatedTotal, currency, language)}
                {hotel.nights ? ` · ${hotel.nights} ${t('hotels.nights', 'nuits')}` : ''}
              </p>
            ) : null}
          </div>
          <span className="rounded-xl bg-sky-50 px-3 py-2 text-xs font-bold text-brand-cyan transition group-hover:bg-brand-cyan group-hover:text-white">
            {t('common.viewDetails', 'Voir les détails')}
          </span>
        </div>
      </div>
    </Link>
  );
};

export default HotelCard;
