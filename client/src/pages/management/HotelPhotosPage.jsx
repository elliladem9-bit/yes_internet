import {
  ArrowDown,
  ArrowUp,
  Building2,
  CheckCircle2,
  ImagePlus,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  WandSparkles,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { SmartImage } from '../../components/common/SmartImage.jsx';
import { EmptyState, ErrorAlert, Spinner } from '../../components/common/UI.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { hotelService } from '../../services/api.js';
import { getLocalized } from '../../utils/format.js';

const SOURCE_LABELS = {
  google_places: 'Google Places',
  unsplash: 'Unsplash',
  pexels: 'Pexels',
  upload: 'Téléversée',
  manual_url: 'URL manuelle',
  existing: 'Image existante',
};

const IMAGE_TYPES = ['exterior', 'room', 'pool', 'restaurant', 'spa', 'beach', 'lobby', 'view', 'other'];
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Unable to read the selected file'));
    reader.readAsDataURL(file);
  });

const sourceLabel = (source, t) =>
  t(`hotelPhotos.sources.${source}`, SOURCE_LABELS[source] || source || '—');

export const ManageHotelPhotosPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef(null);

  const [hotels, setHotels] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [images, setImages] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loadingHotels, setLoadingHotels] = useState(true);
  const [loadingImages, setLoadingImages] = useState(false);
  const [searching, setSearching] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [results, setResults] = useState([]);
  const [searchMeta, setSearchMeta] = useState(null);

  const selectedHotel = useMemo(
    () => hotels.find((hotel) => hotel._id === selectedId) || null,
    [hotels, selectedId]
  );

  const loadHotels = useCallback(async () => {
    setLoadingHotels(true);
    setError('');
    try {
      const response = await hotelService.list({
        includeInactive: 'true',
        limit: 60,
        sort: 'featured',
      });
      const list = response.data || [];
      setHotels(list);
      const requested = searchParams.get('hotel');
      setSelectedId((current) => {
        if (current && list.some((hotel) => hotel._id === current)) return current;
        if (requested && list.some((hotel) => hotel._id === requested)) return requested;
        return list[0]?._id || '';
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingHotels(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadHotels();
  }, [loadHotels]);

  const loadImages = useCallback(async (hotelId) => {
    if (!hotelId) {
      setImages([]);
      setMeta(null);
      return;
    }
    setLoadingImages(true);
    setError('');
    try {
      const response = await hotelService.images(hotelId);
      setImages(response.data || []);
      setMeta(response.meta || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingImages(false);
    }
  }, []);

  useEffect(() => {
    setResults([]);
    setSearchMeta(null);
    setNotice('');
    loadImages(selectedId);
  }, [selectedId, loadImages]);

  const handleSearch = async () => {
    if (!selectedId) return;
    setSearching(true);
    setError('');
    setNotice('');
    try {
      const response = await hotelService.searchImages(selectedId, { limit: 8 });
      setResults(response.data || []);
      setSearchMeta(response.meta || null);
      if (!response.meta?.configured) {
        setNotice(
          response.meta?.warnings?.[0] ||
            t(
              'hotelPhotos.providerMissing',
              'Aucun fournisseur configuré : aucune image générique n’a été proposée.'
            )
        );
      } else if ((response.data || []).length === 0) {
        setNotice(
          response.meta?.warnings?.[0] ||
            t(
              'hotelPhotos.noVerifiedPhoto',
              'Aucune photo vérifiée pour ce nom et cette ville. Aucune association automatique n’a été faite.'
            )
        );
      } else {
        setNotice(
          t('hotelPhotos.searchSuccess', '{{count}} photo(s) vérifiée(s) proposée(s).', {
            count: response.data.length,
          })
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  };

  const handleAdd = async (candidate) => {
    if (!selectedId) return;
    setError('');
    setNotice('');
    try {
      await hotelService.addImage(selectedId, {
        imageUrl: candidate.imageUrl,
        imageSource: candidate.imageSource,
        imageType: candidate.imageType,
        isPrimary: false,
        matchScore: candidate.matchScore,
        providerRef: candidate.providerRef,
        providerPlaceId: candidate.providerPlaceId,
        providerName: candidate.providerName,
        providerUrl: candidate.providerUrl,
        attribution: candidate.attribution,
        license: candidate.license,
        width: candidate.width,
        height: candidate.height,
        thumbnailUrl: candidate.thumbnailUrl,
        caption: candidate.caption,
        alt: candidate.alt,
      });
      setResults((current) =>
        current.map((item) =>
          item.providerRef === candidate.providerRef && item.imageUrl === candidate.imageUrl
            ? { ...item, alreadyInGallery: true }
            : item
        )
      );
      await loadImages(selectedId);
      setNotice(t('hotelPhotos.addedSuccess', 'Photo ajoutée à la galerie.'));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!selectedId || files.length === 0) return;
    setUploading(true);
    setError('');
    setNotice('');
    try {
      let imported = 0;
      for (const file of files) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          throw new Error(
            t('hotelPhotos.invalidType', 'Formats acceptés : JPEG, PNG ou WebP.')
          );
        }
        if (file.size > MAX_UPLOAD_BYTES) {
          throw new Error(
            t('hotelPhotos.tooLarge', 'Chaque image doit faire moins de 5 Mo.')
          );
        }
        const dataUrl = await readFileAsDataUrl(file);
        await hotelService.addImage(selectedId, {
          dataUrl,
          imageSource: 'upload',
          imageType: 'other',
          caption: file.name,
          alt: `${getLocalized(selectedHotel?.name, language)} — ${file.name}`,
        });
        imported += 1;
      }
      await loadImages(selectedId);
      setNotice(
        t('hotelPhotos.uploadSuccess', '{{count}} photo(s) téléversée(s).', { count: imported })
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSetPrimary = async (image) => {
    setError('');
    try {
      await hotelService.updateImage(selectedId, image._id, { isPrimary: true });
      await loadImages(selectedId);
      setNotice(t('hotelPhotos.primarySuccess', 'Photo principale mise à jour.'));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleType = async (image, imageType) => {
    setError('');
    try {
      await hotelService.updateImage(selectedId, image._id, { imageType });
      await loadImages(selectedId);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (image) => {
    if (
      !window.confirm(
        t('hotelPhotos.deleteConfirm', 'Supprimer définitivement cette photo de la galerie ?')
      )
    ) {
      return;
    }
    setError('');
    try {
      await hotelService.removeImage(selectedId, image._id);
      await loadImages(selectedId);
      setNotice(t('hotelPhotos.deletedSuccess', 'Photo supprimée.'));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMove = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    if (images[index]?.isPrimary || images[target]?.isPrimary) return;
    const ordered = [...images];
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    setError('');
    try {
      await Promise.all(
        ordered.map((image, order) =>
          hotelService.updateImage(selectedId, image._id, { displayOrder: order })
        )
      );
      await loadImages(selectedId);
    } catch (err) {
      setError(err.message);
    }
  };

  const configured = searchMeta?.configured ?? meta?.configured;
  const providers = searchMeta?.providers || meta?.providers || [];

  return (
    <div className="space-y-4">
      <div className="card-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 font-display text-xl font-extrabold text-brand-navy">
              <ImagePlus className="h-5 w-5 text-brand-cyan" />
              {t('hotelPhotos.title', 'Photos réelles des hôtels')}
            </h1>
            <p className="mt-1 max-w-3xl text-sm text-slate-500">
              {t(
                'hotelPhotos.subtitle',
                'Recherchez les photos associées à l’établissement exact (nom + ville), prévisualisez-les puis ajoutez-les à la galerie. Aucune image générique n’est associée automatiquement.'
              )}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-bold ${
              configured ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}
          >
            {configured
              ? t('hotelPhotos.providerReady', 'Recherche configurée : {{providers}}', {
                  providers: providers.map((item) => SOURCE_LABELS[item] || item).join(', '),
                })
              : t('hotelPhotos.providerNotReady', 'Aucun fournisseur photo configuré')}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[260px] flex-1">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              {t('hotelPhotos.selectHotel', 'Hôtel concerné')}
            </label>
            <select
              className="input-field"
              value={selectedId}
              onChange={(event) => setSelectedId(event.target.value)}
              disabled={loadingHotels}
            >
              {hotels.map((hotel) => (
                <option key={hotel._id} value={hotel._id}>
                  {getLocalized(hotel.name, language)} — {getLocalized(hotel.destinationId?.name, language)}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleSearch}
            disabled={!selectedId || searching}
            className="btn-primary py-2.5"
          >
            {searching ? <RefreshCw className="h-4 w-4 animate-spin" /> : <WandSparkles className="h-4 w-4" />}
            {searching
              ? t('hotelPhotos.searching', 'Recherche en cours...')
              : t('hotelPhotos.search', 'Rechercher des photos')}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={handleUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={!selectedId || uploading}
            className="btn-secondary py-2.5"
          >
            {uploading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploading
              ? t('hotelPhotos.uploading', 'Téléversement...')
              : t('hotelPhotos.upload', 'Importer depuis l’ordinateur')}
          </button>
          <button
            type="button"
            onClick={() => loadImages(selectedId)}
            className="btn-secondary p-2.5"
            title={t('common.retry')}
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        {selectedHotel && (
          <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
            <Building2 className="me-1 inline h-3.5 w-3.5 text-brand-cyan" />
            {getLocalized(selectedHotel.name, language)} · {selectedHotel.address} ·{' '}
            {getLocalized(selectedHotel.destinationId?.name, language)},{' '}
            {getLocalized(selectedHotel.destinationId?.country, language)}
          </p>
        )}
      </div>

      {error && <ErrorAlert message={error} />}
      {notice && (
        <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs font-medium text-brand-navy">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan" />
          <span>{notice}</span>
        </div>
      )}

      {(searchMeta || (meta && configured === false)) && (
        <div className={`card-surface p-4 text-xs ${configured ? 'text-slate-600' : 'text-amber-800'}`}>
          <p className="font-bold">
            {configured
              ? t('hotelPhotos.howItWorks', 'Règle de correspondance appliquée')
              : t('hotelPhotos.configureTitle', 'Configuration requise pour la recherche réelle')}
          </p>
          <p className="mt-1 leading-relaxed">
            {configured
              ? searchMeta?.verifiedRule ||
                t(
                  'hotelPhotos.verifiedRule',
                  'Le nom exact de l’établissement et la ville doivent apparaître dans les métadonnées ou l’adresse. Sinon, aucune photo n’est renvoyée.'
                )
              : t(
                  'hotelPhotos.configureHint',
                  'Ajoutez GOOGLE_PLACES_API_KEY (ou UNSPLASH_ACCESS_KEY / PEXELS_API_KEY) dans server/.env puis redémarrez l’API. En attendant, aucune image générique n’est proposée.'
                )}
          </p>
          {providers.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-1.5">
              {providers.map((provider) => (
                <span
                  key={provider}
                  className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700"
                >
                  {SOURCE_LABELS[provider] || provider}
                </span>
              ))}
            </p>
          )}
        </div>
      )}

      {results.length > 0 && (
        <div className="card-surface p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-brand-navy">
              <Search className="h-4 w-4 text-brand-cyan" />
              {t('hotelPhotos.candidatesTitle', 'Photos vérifiées proposées')}
            </h2>
            <span className="text-[11px] text-slate-500">
              {t(
                'hotelPhotos.candidatesHint',
                'Les photos Google Places sont liées à la fiche de l’établissement. Les autres sources restent non officielles.'
              )}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {results.map((candidate) => (
              <article
                key={`${candidate.imageSource}-${candidate.providerRef || candidate.imageUrl}`}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <SmartImage
                  src={candidate.thumbnailUrl || candidate.imageUrl}
                  alt={candidate.alt || ''}
                  className="h-40 w-full object-cover"
                />
                <div className="space-y-2 p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {sourceLabel(candidate.imageSource, t)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        candidate.isOfficial
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {candidate.isOfficial
                        ? t('hotelPhotos.official', 'Associée à l’établissement')
                        : t('hotelPhotos.notOfficial', 'Non officielle — à vérifier')}
                    </span>
                    <span className="text-[10px] font-bold text-brand-cyan">
                      {candidate.matchScore}%
                    </span>
                  </div>
                  <p className="line-clamp-2 text-[11px] font-semibold text-brand-navy">
                    {candidate.providerName || candidate.caption}
                  </p>
                  {candidate.match?.address && (
                    <p className="line-clamp-2 text-[10px] text-slate-500">{candidate.match.address}</p>
                  )}
                  <button
                    type="button"
                    disabled={candidate.alreadyInGallery}
                    onClick={() => handleAdd(candidate)}
                    className="btn-primary w-full py-1.5 text-xs"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    {candidate.alreadyInGallery
                      ? t('hotelPhotos.alreadyAdded', 'Déjà dans la galerie')
                      : t('hotelPhotos.addToGallery', 'Ajouter à la galerie')}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <div className="card-surface p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-brand-navy">
            <ShieldCheck className="h-4 w-4 text-brand-cyan" />
            {t('hotelPhotos.galleryTitle', 'Galerie actuelle')} ({images.length})
          </h2>
          <span className="text-[11px] text-slate-500">
            {t(
              'hotelPhotos.galleryHint',
              'La photo principale est utilisée sur les cartes et en tête de la fiche hôtel.'
            )}
          </span>
        </div>

        {loadingImages ? (
          <Spinner />
        ) : images.length === 0 ? (
          <EmptyState
            icon={ImagePlus}
            title={t('hotelPhotos.emptyTitle', 'Aucune photo dans la galerie')}
            description={t(
              'hotelPhotos.emptyDescription',
              'Lancez une recherche vérifiée ou téléversez une photo fournie par l’établissement.'
            )}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {images.map((image, index) => (
              <article
                key={image._id}
                className={`overflow-hidden rounded-2xl border bg-white ${
                  image.isPrimary ? 'border-brand-cyan ring-2 ring-brand-cyan/20' : 'border-slate-200'
                }`}
              >
                <div className="relative">
                  <SmartImage
                    src={image.imageUrl || image.url}
                    alt={image.alt || image.caption || ''}
                    className="h-44 w-full object-cover"
                  />
                  {image.isPrimary && (
                    <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-brand-cyan px-2 py-1 text-[10px] font-bold text-white">
                      <Star className="h-3 w-3 fill-white" />
                      {t('hotelPhotos.primary', 'Photo principale')}
                    </span>
                  )}
                  <span className="absolute end-2 top-2 rounded-full bg-brand-navy/80 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">
                    {sourceLabel(image.imageSource, t)}
                  </span>
                </div>
                <div className="space-y-2 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <select
                      className="input-field py-1.5 text-xs"
                      value={image.imageType || image.category || 'other'}
                      onChange={(event) => handleType(image, event.target.value)}
                    >
                      {IMAGE_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {t(`hotelPhotos.types.${type}`, type)}
                        </option>
                      ))}
                    </select>
                    <span className="text-[10px] text-slate-400">#{image.displayOrder ?? index}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {!image.isPrimary && (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(image)}
                        className="btn-secondary px-2 py-1 text-[11px]"
                      >
                        <Star className="h-3 w-3" />
                        {t('hotelPhotos.setPrimary', 'Définir principale')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleMove(index, -1)}
                      disabled={index === 0 || image.isPrimary || images[index - 1]?.isPrimary}
                      className="btn-secondary p-1.5 disabled:opacity-40"
                      title={t('hotelPhotos.moveUp', 'Monter')}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(index, 1)}
                      disabled={index === images.length - 1 || image.isPrimary || images[index + 1]?.isPrimary}
                      className="btn-secondary p-1.5 disabled:opacity-40"
                      title={t('hotelPhotos.moveDown', 'Descendre')}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(image)}
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                      title={t('common.delete')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {image.attribution && (
                    <p className="line-clamp-2 text-[10px] text-slate-400">{image.attribution}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
