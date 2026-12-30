import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Edit3,
  Eye,
  Megaphone,
  Plus,
  Power,
  RefreshCw,
  Star,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState, ErrorAlert, Modal, Spinner } from '../../components/common/UI.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { promotionService } from '../../services/api.js';
import { formatDateTime } from '../../utils/format.js';

const PAGES = ['home', 'hotels', 'flights', 'destinations', 'offers', 'recommendations', 'about', 'contact'];

const toLocalInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

const emptyForm = {
  message: '',
  backgroundColor: '#0B2545',
  textColor: '#E0F2FE',
  linkUrl: '',
  isActive: true,
  isFeatured: false,
  startDate: '',
  endDate: '',
  displayOrder: 0,
  displayDuration: 7,
  pages: ['all'],
};

const broadcastPromotionsUpdate = () => {
  try {
    window.localStorage.setItem('yi_promotions_rev', String(Date.now()));
  } catch {
    // Storage may be unavailable in private browsing mode.
  }
  window.dispatchEvent(new Event('yi:promotions-updated'));
};

const promotionStatus = (promotion) => {
  const now = Date.now();
  if (!promotion.isActive) return 'inactive';
  if (promotion.startDate && new Date(promotion.startDate).getTime() > now) return 'scheduled';
  if (promotion.endDate && new Date(promotion.endDate).getTime() < now) return 'expired';
  return 'live';
};

const STATUS_STYLES = {
  live: 'bg-emerald-50 text-emerald-700',
  scheduled: 'bg-sky-50 text-brand-cyan',
  expired: 'bg-slate-100 text-slate-500',
  inactive: 'bg-slate-100 text-slate-500',
};

export const ManagePromotionsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await promotionService.listAll();
      setPromotions(response.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activePreview = useMemo(
    () => promotions.find((promotion) => promotionStatus(promotion) === 'live'),
    [promotions]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      displayOrder: promotions.length,
      pages: ['all'],
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (promotion) => {
    setEditing(promotion);
    setForm({
      message: promotion.message || '',
      backgroundColor: promotion.backgroundColor || '#0B2545',
      textColor: promotion.textColor || '#E0F2FE',
      linkUrl: promotion.linkUrl || '',
      isActive: promotion.isActive !== false,
      isFeatured: Boolean(promotion.isFeatured),
      startDate: toLocalInput(promotion.startDate),
      endDate: toLocalInput(promotion.endDate),
      displayOrder: promotion.displayOrder || 0,
      displayDuration: promotion.displayDuration || 7,
      pages: promotion.pages?.length ? promotion.pages : ['all'],
    });
    setError('');
    setModalOpen(true);
  };

  const togglePage = (page) => {
    setForm((current) => {
      if (page === 'all') return { ...current, pages: ['all'] };
      const withoutAll = current.pages.filter((item) => item !== 'all');
      const pages = withoutAll.includes(page)
        ? withoutAll.filter((item) => item !== page)
        : [...withoutAll, page];
      return { ...current, pages: pages.length ? pages : ['all'] };
    });
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        message: form.message.trim(),
        backgroundColor: form.backgroundColor,
        textColor: form.textColor,
        linkUrl: form.linkUrl.trim(),
        isActive: form.isActive,
        isFeatured: form.isFeatured,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        displayOrder: Number(form.displayOrder) || 0,
        displayDuration: Number(form.displayDuration) || 7,
        pages: form.pages,
      };
      if (editing) await promotionService.update(editing._id, payload);
      else await promotionService.create(payload);
      setModalOpen(false);
      setEditing(null);
      await load();
      broadcastPromotionsUpdate();
      setNotice(
        editing
          ? t('promotions.updatedSuccess', 'Promotion mise à jour. Le site public est actualisé.')
          : t('promotions.createdSuccess', 'Promotion créée. Le site public est actualisé.')
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (promotion) => {
    setError('');
    setNotice('');
    try {
      await promotionService.toggle(promotion._id);
      await load();
      broadcastPromotionsUpdate();
      setNotice(
        promotion.isActive
          ? t('promotions.disabledSuccess', 'Promotion désactivée.')
          : t('promotions.enabledSuccess', 'Promotion activée.')
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (promotion) => {
    if (
      !window.confirm(
        t('promotions.deleteConfirm', 'Supprimer définitivement cette promotion ?')
      )
    ) {
      return;
    }
    setError('');
    try {
      await promotionService.remove(promotion._id);
      await load();
      broadcastPromotionsUpdate();
      setNotice(t('promotions.deletedSuccess', 'Promotion supprimée.'));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMove = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= promotions.length) return;
    const ordered = [...promotions];
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    setError('');
    try {
      await Promise.all(
        ordered.map((promotion, order) =>
          promotionService.update(promotion._id, { displayOrder: order })
        )
      );
      await load();
      broadcastPromotionsUpdate();
    } catch (err) {
      setError(err.message);
    }
  };

  const pageLabel = (page) =>
    page === 'all'
      ? t('promotions.allPages', 'Toutes les pages')
      : t(`promotions.pageLabels.${page}`, page);

  return (
    <div className="space-y-4">
      <div className="card-surface flex flex-wrap items-start justify-between gap-4 p-5">
        <div>
          <h1 className="flex items-center gap-2 font-display text-xl font-extrabold text-brand-navy">
            <Megaphone className="h-5 w-5 text-brand-cyan" />
            {t('promotions.title', 'Gestion de la barre promotionnelle')}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            {t(
              'promotions.subtitle',
              'Activez, planifiez et faites tourner plusieurs messages. Toute modification est visible sur le site public sans toucher au code source.'
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={load} className="btn-secondary py-2" title={t('common.retry')}>
            <RefreshCw className="h-4 w-4" />
          </button>
          <button type="button" onClick={openCreate} className="btn-primary py-2">
            <Plus className="h-4 w-4" />
            {t('promotions.add', 'Nouvelle promotion')}
          </button>
        </div>
      </div>

      {error && !modalOpen && <ErrorAlert message={error} />}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
          {notice}
        </div>
      )}

      <div className="card-surface overflow-hidden p-5">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-brand-navy">
            <Eye className="h-4 w-4 text-brand-cyan" />
            {t('promotions.publicPreview', 'Aperçu de la barre publique')}
          </h2>
          <span className="text-[11px] text-slate-500">
            {activePreview
              ? t('promotions.previewLiveHint', 'Rotation automatique selon la durée de chaque message.')
              : t('promotions.previewHidden', 'Aucune promotion active : la barre est entièrement masquée.')}
          </span>
        </div>
        {activePreview ? (
          <div
            className="rounded-xl px-4 py-2.5 text-center text-[13px] font-semibold"
            style={{
              backgroundColor: activePreview.backgroundColor || '#0B2545',
              color: activePreview.textColor || '#E0F2FE',
            }}
          >
            <Megaphone className="me-2 inline h-3.5 w-3.5" />
            {activePreview.message}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
            {t('promotions.noActiveBar', 'La barre promotionnelle est masquée sur le site public.')}
          </div>
        )}
      </div>

      {loading ? (
        <Spinner />
      ) : promotions.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title={t('promotions.emptyTitle', 'Aucune promotion')}
          description={t(
            'promotions.emptyDescription',
            'Créez un premier message pour afficher la barre promotionnelle sur le site.'
          )}
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              {t('promotions.add', 'Nouvelle promotion')}
            </button>
          }
        />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full min-w-[1040px] text-start text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">#</th>
                <th className="px-4 py-3 text-start">{t('promotions.message', 'Message')}</th>
                <th className="px-4 py-3 text-start">{t('promotions.status', 'Statut')}</th>
                <th className="px-4 py-3 text-start">{t('promotions.schedule', 'Planification')}</th>
                <th className="px-4 py-3 text-start">{t('promotions.pages', 'Pages')}</th>
                <th className="px-4 py-3 text-start">{t('promotions.duration', 'Durée')}</th>
                <th className="px-4 py-3 text-end">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {promotions.map((promotion, index) => {
                const status = promotionStatus(promotion);
                return (
                  <tr key={promotion._id} className="align-top hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold text-slate-500">{promotion.displayOrder}</span>
                        <div className="flex flex-col">
                          <button
                            type="button"
                            onClick={() => handleMove(index, -1)}
                            disabled={index === 0}
                            className="text-slate-400 hover:text-brand-navy disabled:opacity-30"
                            title={t('promotions.moveUp', 'Monter')}
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(index, 1)}
                            disabled={index === promotions.length - 1}
                            className="text-slate-400 hover:text-brand-navy disabled:opacity-30"
                            title={t('promotions.moveDown', 'Descendre')}
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="max-w-sm px-4 py-3">
                      <div
                        className="mb-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: promotion.backgroundColor || '#0B2545',
                          color: promotion.textColor || '#E0F2FE',
                        }}
                      >
                        {promotion.message}
                      </div>
                      {promotion.isFeatured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                          {t('promotions.featured', 'Mise en avant')}
                        </span>
                      )}
                      {promotion.linkUrl && (
                        <p className="mt-1 truncate text-[10px] text-slate-400">{promotion.linkUrl}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_STYLES[status]}`}
                      >
                        {t(`promotions.statuses.${status}`, status)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggle(promotion)}
                        className={`mt-1.5 flex items-center gap-1 text-[10px] font-bold ${
                          promotion.isActive ? 'text-red-600' : 'text-emerald-600'
                        }`}
                      >
                        <Power className="h-3 w-3" />
                        {promotion.isActive
                          ? t('promotions.deactivate', 'Désactiver')
                          : t('promotions.activate', 'Activer')}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-500">
                      <p className="flex items-center gap-1">
                        <CalendarClock className="h-3 w-3" />
                        {promotion.startDate
                          ? formatDateTime(promotion.startDate, language)
                          : t('promotions.immediate', 'Immédiat')}
                      </p>
                      <p className="mt-1">
                        {promotion.endDate
                          ? t('promotions.until', 'Jusqu’au') +
                            ' ' +
                            formatDateTime(promotion.endDate, language)
                          : t('promotions.noEndDate', 'Sans date de fin')}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-600">
                      <div className="flex max-w-[190px] flex-wrap gap-1">
                        {(promotion.pages || ['all']).map((page) => (
                          <span key={page} className="rounded-full bg-slate-100 px-2 py-0.5">
                            {pageLabel(page)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[11px] font-semibold text-brand-navy">
                      {promotion.displayDuration}s
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(promotion)}
                          className="btn-secondary px-2.5 py-1 text-xs"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          {t('common.edit')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(promotion)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          title={t('common.delete')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing
            ? t('promotions.editTitle', 'Modifier la promotion')
            : t('promotions.newTitle', 'Nouvelle promotion')
        }
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && <ErrorAlert message={error} />}

          <div>
            <p className="mb-1.5 flex items-center gap-2 text-xs font-bold text-brand-navy">
              <Eye className="h-3.5 w-3.5 text-brand-cyan" />
              {t('promotions.livePreview', 'Aperçu en direct')}
            </p>
            <div
              className="rounded-xl px-4 py-2.5 text-center text-[13px] font-semibold"
              style={{
                backgroundColor: form.backgroundColor,
                color: form.textColor,
              }}
            >
              <Megaphone className="me-2 inline h-3.5 w-3.5" />
              {form.message || t('promotions.previewPlaceholder', 'Votre message promotionnel apparaîtra ici')}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              {t('promotions.message', 'Message')}
            </label>
            <textarea
              required
              rows={2}
              maxLength={300}
              className="input-field"
              value={form.message}
              onChange={(event) => setForm({ ...form, message: event.target.value })}
              placeholder={t(
                'promotions.messagePlaceholder',
                '✈️ Offre spéciale : Réservez votre prochain voyage avec YES INTERNET !'
              )}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                {t('promotions.backgroundColor', 'Couleur de fond')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.backgroundColor}
                  onChange={(event) => setForm({ ...form, backgroundColor: event.target.value })}
                  className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                />
                <input
                  className="input-field"
                  value={form.backgroundColor}
                  onChange={(event) => setForm({ ...form, backgroundColor: event.target.value })}
                  pattern="^#[0-9a-fA-F]{6}$"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                {t('promotions.textColor', 'Couleur du texte')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.textColor}
                  onChange={(event) => setForm({ ...form, textColor: event.target.value })}
                  className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                />
                <input
                  className="input-field"
                  value={form.textColor}
                  onChange={(event) => setForm({ ...form, textColor: event.target.value })}
                  pattern="^#[0-9a-fA-F]{6}$"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                {t('promotions.linkUrl', 'Lien vers une offre ou une page')}
              </label>
              <input
                className="input-field"
                value={form.linkUrl}
                onChange={(event) => setForm({ ...form, linkUrl: event.target.value })}
                placeholder="/offers/demo-istanbul-bosphorus-6d"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                {t('promotions.displayOrder', 'Ordre d’affichage')}
              </label>
              <input
                type="number"
                className="input-field"
                value={form.displayOrder}
                onChange={(event) => setForm({ ...form, displayOrder: event.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                {t('promotions.startDate', 'Début de diffusion')}
              </label>
              <input
                type="datetime-local"
                className="input-field"
                value={form.startDate}
                onChange={(event) => setForm({ ...form, startDate: event.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                {t('promotions.endDate', 'Fin de diffusion')}
              </label>
              <input
                type="datetime-local"
                className="input-field"
                value={form.endDate}
                onChange={(event) => setForm({ ...form, endDate: event.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                {t('promotions.durationSeconds', 'Durée d’affichage (secondes)')}
              </label>
              <input
                type="number"
                min="3"
                max="60"
                className="input-field"
                value={form.displayDuration}
                onChange={(event) => setForm({ ...form, displayDuration: event.target.value })}
              />
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-semibold text-slate-500">
              {t('promotions.pages', 'Pages de diffusion')}
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => togglePage('all')}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                  form.pages.includes('all')
                    ? 'border-brand-cyan bg-brand-cyan text-white'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                {t('promotions.allPages', 'Toutes les pages')}
              </button>
              {PAGES.map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => togglePage(page)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                    form.pages.includes(page)
                      ? 'border-brand-navy bg-brand-navy text-white'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {pageLabel(page)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-5 rounded-xl bg-slate-50 p-3 text-xs font-semibold">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
              />
              {t('promotions.active', 'Active')}
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(event) => setForm({ ...form, isFeatured: event.target.checked })}
              />
              {t('promotions.featured', 'Mise en avant')}
              <span className="font-normal text-slate-400">
                ({t('promotions.featuredHint', 'une seule à la fois')})
              </span>
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? t('common.loading') : t('common.save')}
            </button>
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              {t('common.close', 'Fermer')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
