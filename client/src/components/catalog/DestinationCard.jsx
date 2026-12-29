import { MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { formatCurrency, getLocalized } from '../../utils/format.js';
import { SmartImage } from '../common/SmartImage.jsx';

export const DestinationCard = ({ destination }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();

  const name = getLocalized(destination.name, language);
  const country = getLocalized(destination.country, language);

  return (
    <Link
      to={`/destinations/${destination.slug || destination._id}`}
      className="group relative block h-64 overflow-hidden rounded-2xl bg-brand-navy shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-soft"
    >
      <SmartImage
        src={destination.coverImage}
        alt={name}
        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-brand-navy/90 via-brand-navy/25 to-transparent" />
      <div className="absolute start-3 top-3 flex gap-1.5">
        <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          {t(`regions.${destination.region}`, destination.region)}
        </span>
        {destination.isFeatured && (
          <span className="rounded-full bg-brand-amber/95 px-2.5 py-1 text-[11px] font-bold text-brand-navy">
            {t('hotels.featured', 'Coup de cœur')}
          </span>
        )}
      </div>
      <div className="absolute bottom-4 end-4 start-4 text-white">
        <div className="flex items-center gap-1 text-xs font-medium text-brand-amber">
          <MapPin className="h-3.5 w-3.5" />
          <span>{country}</span>
        </div>
        <h3 className="mt-0.5 font-display text-xl font-extrabold">{name}</h3>
        <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-200">
          <span>
            {destination.hotelCount || 0} {t('hotels.title', 'hôtels')} ·{' '}
            {destination.offerCount || 0} {t('nav.offers', 'offres').toLowerCase()}
          </span>
          {destination.hotelStartingPrice ? (
            <span className="font-bold text-white">
              {formatCurrency(destination.hotelStartingPrice, 'TND', language)}+
            </span>
          ) : destination.startingPrice ? (
            <span className="font-bold text-white">
              {formatCurrency(destination.startingPrice, 'TND', language)}+
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
};
