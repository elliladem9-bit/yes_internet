import { AlertTriangle, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OfferCard } from '../../components/catalog/OfferCard.jsx';
import { EmptyState, ErrorAlert, Spinner } from '../../components/common/UI.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { aiService, catalogService } from '../../services/api.js';
import { formatCurrency, getLocalized } from '../../utils/format.js';

const REGIONS = ['north_africa', 'europe', 'middle_east', 'asia', 'americas', 'indian_ocean'];
const TRAVEL_TYPES = ['package', 'weekend', 'honeymoon', 'family', 'adventure', 'luxury', 'cultural', 'beach'];
const PREF_TAGS = ['beach', 'culture', 'adventure', 'family', 'luxury', 'honeymoon', 'city_break', 'desert', 'nature', 'gastronomy'];

export const RecommendationsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();

  const [destinations, setDestinations] = useState([]);
  const [form, setForm] = useState({
    budget: 1500,
    travelers: 2,
    destinationId: '',
    region: '',
    durationDays: 5,
    travelType: '',
    departureMonth: '',
    preferences: ['culture'],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    catalogService
      .listDestinations({ limit: 50 })
      .then((res) => setDestinations(res.data || []))
      .catch(() => {});
  }, []);

  const togglePref = (tag) => {
    setForm((prev) => ({
      ...prev,
      preferences: prev.preferences.includes(tag)
        ? prev.preferences.filter((t) => t !== tag)
        : [...prev.preferences, tag],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const data = await aiService.recommend({
        budget: Number(form.budget),
        travelers: Number(form.travelers),
        destinationId: form.destinationId || null,
        region: form.region || null,
        durationDays: form.durationDays ? Number(form.durationDays) : null,
        travelType: form.travelType || null,
        departureMonth: form.departureMonth ? Number(form.departureMonth) : null,
        preferences: form.preferences,
        language,
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-brand-cyan">
          <Sparkles className="h-3.5 w-3.5" />
          {t('home.aiSectionBadge')}
        </span>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-brand-navy">
          {t('recommender.title')}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">{t('recommender.subtitle')}</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Form */}
        <form onSubmit={handleSubmit} className="card-surface space-y-4 p-6 lg:col-span-1">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('recommender.budget')}
              </label>
              <input
                type="number"
                min={100}
                required
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('recommender.travelers')}
              </label>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={form.travelers}
                onChange={(e) => setForm({ ...form, travelers: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              {t('recommender.destination')} ({t('common.optional')})
            </label>
            <select
              value={form.destinationId}
              onChange={(e) => setForm({ ...form, destinationId: e.target.value })}
              className="input-field"
            >
              <option value="">{t('common.all')}</option>
              {destinations.map((d) => (
                <option key={d._id} value={d._id}>
                  {getLocalized(d.name, language)} — {getLocalized(d.country, language)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('recommender.region')}
              </label>
              <select
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                className="input-field"
              >
                <option value="">{t('common.all')}</option>
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {t(`regions.${r}`)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('recommender.duration')}
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={form.durationDays}
                onChange={(e) => setForm({ ...form, durationDays: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('recommender.travelType')}
              </label>
              <select
                value={form.travelType}
                onChange={(e) => setForm({ ...form, travelType: e.target.value })}
                className="input-field"
              >
                <option value="">{t('common.all')}</option>
                {TRAVEL_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(`categories.${type}`)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {t('recommender.departureMonth')}
              </label>
              <input
                type="number"
                min={1}
                max={12}
                placeholder="1–12"
                value={form.departureMonth}
                onChange={(e) => setForm({ ...form, departureMonth: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-600">
              {t('recommender.preferences')}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PREF_TAGS.map((tag) => {
                const active = form.preferences.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => togglePref(tag)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? 'border-brand-cyan bg-brand-cyan text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-cyan'
                    }`}
                  >
                    {t(`tags.${tag}`)}
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <Sparkles className="h-4 w-4" />
            {submitting ? t('common.loading') : t('recommender.submit')}
          </button>
        </form>

        {/* Results */}
        <div className="space-y-6 lg:col-span-2">
          {error && <ErrorAlert message={error} />}
          {submitting && <Spinner />}

          {!submitting && !result && (
            <EmptyState
              icon={Sparkles}
              title={t('recommender.title')}
              description={t('recommender.subtitle')}
            />
          )}

          {!submitting && result && (
            <>
              <div className="card-surface border-sky-200 bg-gradient-to-br from-white to-sky-50/70 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-brand-navy">
                    {t('recommender.explanationTitle')}
                  </h2>
                  <span className="rounded-full bg-brand-navy px-3 py-1 text-[11px] font-bold text-white">
                    v{result.recommendation?.meta?.algorithmVersion} ·{' '}
                    {result.recommendation?.meta?.provider}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {result.recommendation?.explanation}
                </p>
              </div>

              {result.usedRelaxedBudget && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-800">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{t('recommender.relaxedAlert')}</span>
                </div>
              )}

              <div className="grid gap-6 sm:grid-cols-2">
                {(result.enrichedResults || []).map((item) => (
                  <div key={item.offer._id} className="space-y-2">
                    <OfferCard
                      offer={item.offer}
                      badgeText={`${t('recommender.matchScore')}: ${item.score}/100`}
                    />
                    <div className="card-surface px-4 py-3 text-xs text-slate-600">
                      <div className="mb-1.5 flex items-center justify-between font-bold text-brand-navy">
                        <span>{t('recommender.totalForGroup')}</span>
                        <span>{formatCurrency(item.totalCost, item.offer.currency, language)}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-center text-[10px]">
                        <div className="rounded bg-slate-50 p-1">
                          Budget <strong>{item.scoreBreakdown.budgetScore}</strong>
                        </div>
                        <div className="rounded bg-slate-50 p-1">
                          Dest <strong>{item.scoreBreakdown.destinationScore}</strong>
                        </div>
                        <div className="rounded bg-slate-50 p-1">
                          Days <strong>{item.scoreBreakdown.durationScore}</strong>
                        </div>
                        <div className="rounded bg-slate-50 p-1">
                          Prefs <strong>{item.scoreBreakdown.preferenceScore}</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
