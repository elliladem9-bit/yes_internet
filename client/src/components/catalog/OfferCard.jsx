import { ArrowRight, Calendar, MapPin, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { formatCurrency, formatDate, getLocalized } from '../../utils/format.js';

export const OfferCard = ({ offer, badgeText = null }) => {
  const { t } = useTranslation();
  const { language, isRTL } = useLanguage();

  const title = getLocalized(offer.title, language);
  const summary = getLocalized(offer.summary, language);
  const destName = offer.destinationId ? getLocalized(offer.destinationId.name, language) : '';
  const country = offer.destinationId ? getLocalized(offer.destinationId.country, language) : '';
  const image = offer.images?.[0] || offer.destinationId?.coverImage || '';
  const soldOut = Number(offer.availableSeats) <= 0;

  return (
    <Link
      to={`/offers/${offer.slug || offer._id}`}
      className="card-surface group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-soft"
    >
      <div className="relative h-52 overflow-hidden bg-slate-200">
        {image ? (
          <img
            src={image}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-navy/60 via-transparent to-transparent" />
        <div className="absolute start-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-brand-navy shadow-sm">
            {t(`categories.${offer.category}`, offer.category)}
          </span>
          {offer.isSampleData && (
            <span className="rounded-full bg-brand-amber px-2.5 py-1 text-[11px] font-bold text-brand-navy">
              {t('common.demoBadge')}
            </span>
          )}
          {badgeText && (
            <span className="rounded-full bg-brand-cyan px-2.5 py-1 text-[11px] font-bold text-white">
              {badgeText}
            </span>
          )}
        </div>
        <div className="absolute bottom-3 start-3 flex items-center gap-1.5 text-xs font-semibold text-white">
          <MapPin className="h-3.5 w-3.5 text-brand-amber" />
          <span>
            {destName}
            {country ? `, ${country}` : ''}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 font-display text-base font-bold text-brand-navy transition group-hover:text-brand-cyan">
          {title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-slate-600">{summary}</p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-brand-cyan" />
            {offer.durationDays} {t('common.days')} · {formatDate(offer.departureDate, language)}
          </span>
          <span
            className={`inline-flex items-center gap-1 font-semibold ${
              soldOut
                ? 'text-red-600'
                : offer.availableSeats <= 5
                ? 'text-amber-600'
                : 'text-emerald-600'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            {soldOut ? t('common.soldOut') : `${offer.availableSeats} ${t('common.seatsLeft')}`}
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="font-display text-xl font-extrabold text-brand-navy">
              {formatCurrency(offer.pricePerPerson, offer.currency, language)}
            </p>
            <p className="text-[11px] font-medium text-slate-400">{t('common.perPerson')}</p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-cyan group-hover:text-brand-navy">
            {t('common.viewDetails')}
            <ArrowRight className={`h-3.5 w-3.5 transition ${isRTL ? 'rotate-180' : ''}`} />
          </span>
        </div>
      </div>
    </Link>
  );
};
