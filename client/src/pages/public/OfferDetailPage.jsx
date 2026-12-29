import { Bot, Calendar, CheckCircle2, Clock, MapPin, ShieldCheck, Users, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorAlert, Spinner } from '../../components/common/UI.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { bookingService, catalogService, paymentService } from '../../services/api.js';
import { formatCurrency, formatDate, getLocalized } from '../../utils/format.js';

export const OfferDetailPage = () => {
  const { idOrSlug } = useParams();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [offer, setOffer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [travelers, setTravelers] = useState(1);
  const [departureDate, setDepartureDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('card_simulated');
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingMsg, setBookingMsg] = useState('');
  const [bookingErr, setBookingErr] = useState('');

  const loadOffer = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await catalogService.getOffer(idOrSlug);
      setOffer(data);
      setDepartureDate(data.departureDate ? new Date(data.departureDate).toISOString().slice(0, 10) : '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOffer();
  }, [idOrSlug]);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmitting(true);
    setBookingErr('');
    setBookingMsg('');

    try {
      const created = await bookingService.create({
        offerId: offer._id,
        travelers: Number(travelers),
        requestedDepartureDate: departureDate || offer.departureDate,
        paymentMethod,
        specialRequests,
      });

      // If client chooses simulated card payment, complete simulated payment immediately
      if (paymentMethod === 'card_simulated') {
        await paymentService.simulate({
          bookingId: created.booking._id,
          method: 'card_simulated',
        });
      }

      setBookingMsg(
        `${t('offerDetail.bookingSuccess')} Ref: ${created.booking.bookingRef}`
      );
      setOffer((prev) => ({
        ...prev,
        availableSeats: created.remainingSeats,
      }));
    } catch (err) {
      setBookingErr(err.message || t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="mx-auto max-w-7xl px-4 py-10"><Spinner /></div>;
  if (error || !offer) return <div className="mx-auto max-w-3xl px-4 py-12"><ErrorAlert message={error} onRetry={loadOffer} /></div>;

  const title = getLocalized(offer.title, language);
  const description = getLocalized(offer.description, language);
  const dest = offer.destinationId;
  const image = offer.images?.[0] || dest?.coverImage;
  const soldOut = offer.availableSeats <= 0;
  const totalEstimate = offer.pricePerPerson * Number(travelers || 1);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <div className="relative h-72 overflow-hidden rounded-3xl bg-brand-navy shadow-soft sm:h-96">
        {image && (
          <img src={image} alt={title} className="h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-navy/90 via-brand-navy/30 to-transparent" />
        <div className="absolute bottom-6 end-6 start-6 text-white">
          <div className="mb-2 flex flex-wrap gap-2">
            <span className="rounded-full bg-brand-cyan px-3 py-1 text-xs font-bold">
              {t(`categories.${offer.category}`, offer.category)}
            </span>
            {offer.isSampleData && (
              <span className="rounded-full bg-brand-amber px-3 py-1 text-xs font-bold text-brand-navy">
                {t('common.demoBadge')}
              </span>
            )}
          </div>
          <h1 className="font-display text-2xl font-extrabold sm:text-4xl">{title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-sky-100">
            {dest && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-brand-amber" />
                {getLocalized(dest.name, language)}, {getLocalized(dest.country, language)}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-brand-amber" />
              {offer.durationDays} {t('common.days')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-brand-amber" />
              {formatDate(offer.departureDate, language)} → {formatDate(offer.returnDate, language)}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Details */}
        <div className="space-y-8 lg:col-span-2">
          <div className="card-surface p-6">
            <h2 className="font-display text-xl font-bold text-brand-navy">{getLocalized(offer.summary, language)}</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {description}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {(offer.tags || []).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600"
                >
                  #{t(`tags.${tag}`, tag)}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent('yi:open-chat', {
                    detail: { prompt: `${title}` },
                  })
                )
              }
              className="btn-secondary mt-5"
            >
              <Bot className="h-4 w-4 text-brand-cyan" />
              {t('offerDetail.askAi')}
            </button>
          </div>

          {/* Inclusions / Exclusions */}
          {(offer.inclusions?.length > 0 || offer.exclusions?.length > 0) && (
            <div className="grid gap-5 sm:grid-cols-2">
              {offer.inclusions?.length > 0 && (
                <div className="card-surface p-6">
                  <h3 className="font-display text-base font-bold text-brand-navy">
                    {t('offerDetail.inclusions')}
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {offer.inclusions.map((inc, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{getLocalized(inc, language)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {offer.exclusions?.length > 0 && (
                <div className="card-surface p-6">
                  <h3 className="font-display text-base font-bold text-brand-navy">
                    {t('offerDetail.exclusions')}
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {offer.exclusions.map((exc, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span>{getLocalized(exc, language)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Itinerary */}
          {offer.itinerary?.length > 0 && (
            <div className="card-surface p-6">
              <h3 className="font-display text-lg font-bold text-brand-navy">
                {t('offerDetail.itinerary')}
              </h3>
              <div className="mt-4 space-y-4">
                {offer.itinerary.map((step) => (
                  <div key={step.day} className="flex gap-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-navy text-xs font-extrabold text-white">
                      J{step.day}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-brand-navy">
                        {getLocalized(step.title, language)}
                      </h4>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {getLocalized(step.description, language)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Booking Card */}
        <div>
          <div className="card-surface sticky top-24 p-6">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="font-display text-3xl font-extrabold text-brand-navy">
                  {formatCurrency(offer.pricePerPerson, offer.currency, language)}
                </p>
                <p className="text-xs font-medium text-slate-500">{t('common.perPerson')}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                  soldOut
                    ? 'bg-red-50 text-red-700'
                    : offer.availableSeats <= 5
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                {soldOut ? t('common.soldOut') : `${offer.availableSeats} ${t('common.seatsLeft')}`}
              </span>
            </div>

            <form onSubmit={handleBook} className="mt-5 space-y-4">
              <h3 className="font-display text-base font-bold text-brand-navy">
                {t('offerDetail.bookingBoxTitle')}
              </h3>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  {t('offerDetail.travelers')}
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, offer.availableSeats)}
                  value={travelers}
                  onChange={(e) => setTravelers(e.target.value)}
                  disabled={soldOut}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  {t('offerDetail.departureDate')}
                </label>
                <input
                  type="date"
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  disabled={soldOut}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  {t('offerDetail.paymentMethod')}
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={soldOut}
                  className="input-field"
                >
                  <option value="card_simulated">{t('offerDetail.cardSimulated')}</option>
                  <option value="bank_transfer">{t('offerDetail.bankTransfer')}</option>
                  <option value="agency_cash">{t('offerDetail.agencyCash')}</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  {t('offerDetail.specialRequests')} ({t('common.optional')})
                </label>
                <textarea
                  rows={2}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  disabled={soldOut}
                  className="input-field"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="text-xs font-semibold text-slate-600">
                  {t('offerDetail.estimatedTotal')}
                </span>
                <span className="font-display text-lg font-extrabold text-brand-navy">
                  {formatCurrency(totalEstimate, offer.currency, language)}
                </span>
              </div>

              <p className="flex items-start gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-cyan" />
                <span>{t('common.simulatedPaymentNote')}</span>
              </p>

              {bookingErr && <ErrorAlert message={bookingErr} />}
              {bookingMsg && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
                  {bookingMsg}
                  <Link to="/client/bookings" className="ms-2 underline">
                    {t('nav.dashboard')}
                  </Link>
                </div>
              )}

              {soldOut ? (
                <button type="button" disabled className="btn-secondary w-full">
                  {t('common.soldOut')}
                </button>
              ) : user ? (
                <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                  {submitting ? t('common.loading') : t('offerDetail.confirmBooking')}
                </button>
              ) : (
                <Link to="/login" className="btn-primary w-full py-3">
                  {t('offerDetail.loginToBook')}
                </Link>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
