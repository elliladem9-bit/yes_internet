import {
  BedDouble,
  Building2,
  Calendar,
  Edit3,
  MapPin,
  Plane,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SmartImage } from '../../components/common/SmartImage.jsx';
import { EmptyState, ErrorAlert, Modal, Spinner, StatusBadge } from '../../components/common/UI.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import {
  bookingService,
  catalogService,
  flightReservationService,
  flightService,
  hotelReservationService,
  hotelService,
  reviewService,
} from '../../services/api.js';
import {
  AMENITY_KEYS,
  cabinClassLabel,
  formatCurrency,
  formatDate,
  formatDateTime,
  getLocalized,
} from '../../utils/format.js';

const inputClass = 'input-field';

const toLocalInput = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const emptyHotelForm = (destinationId = '') => ({
  nameFr: '',
  nameEn: '',
  nameAr: '',
  descriptionFr: '',
  descriptionEn: '',
  descriptionAr: '',
  destinationId,
  address: '',
  district: '',
  starRating: 4,
  guestRating: 8.5,
  pricePerNight: 150,
  amenities: ['wifi', 'breakfast'],
  tags: [],
  coverImage: '',
  imagesText: '',
  latitude: '',
  longitude: '',
  checkInTime: '14:00',
  checkOutTime: '11:00',
  freeCancellationDays: 2,
  isFeatured: false,
  isActive: true,
});

const emptyRoomForm = () => ({
  nameFr: '',
  nameEn: '',
  nameAr: '',
  descriptionFr: '',
  descriptionEn: '',
  descriptionAr: '',
  roomType: 'standard',
  capacity: 2,
  bedType: 'Lit double',
  sizeSqm: 25,
  pricePerNight: 150,
  totalRooms: 10,
  availableRooms: 10,
  isActive: true,
});

const emptyFlightForm = (airlineId = '') => {
  const dep = new Date(Date.now() + 10 * 86400000);
  dep.setHours(9, 0, 0, 0);
  const arr = new Date(dep.getTime() + 150 * 60000);
  return {
    flightNumber: '',
    airlineId,
    originCode: 'TUN',
    originCityFr: 'Tunis',
    originCityEn: 'Tunis',
    originCityAr: 'تونس',
    originAirport: 'Aéroport Tunis-Carthage',
    destinationCode: 'IST',
    destinationCityFr: 'Istanbul',
    destinationCityEn: 'Istanbul',
    destinationCityAr: 'إسطنبول',
    destinationAirport: 'Aéroport Istanbul',
    departureTime: toLocalInput(dep),
    arrivalTime: toLocalInput(arr),
    durationMinutes: 150,
    stops: 0,
    stopoverCity: '',
    cabinClass: 'economy',
    price: 450,
    totalSeats: 120,
    availableSeats: 120,
    baggageIncluded: '1 bagage cabine 7kg',
    refundable: false,
    isDemo: true,
    isActive: true,
  };
};

const TAGS_LIST = ['beach', 'culture', 'adventure', 'family', 'luxury', 'honeymoon', 'city_break', 'desert', 'nature', 'gastronomy'];
const ROOM_TYPES = ['standard', 'superior', 'deluxe', 'suite', 'family', 'villa', 'bungalow'];

/* ============================ HOTELS ============================ */

export const ManageHotelsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [hotels, setHotels] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyHotelForm());
  const [rooms, setRooms] = useState([]);
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomForm, setRoomForm] = useState(emptyRoomForm());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [hRes, dRes] = await Promise.all([
        hotelService.list({ includeInactive: 'true', limit: 60, sort: 'featured', search: search || undefined }),
        catalogService.listDestinations({ includeInactive: 'true', limit: 100 }),
      ]);
      setHotels(hRes.data || []);
      setDestinations(dRes.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyHotelForm(destinations[0]?._id || ''));
    setRooms([]);
    setModalOpen(true);
  };

  const openEdit = async (hotel) => {
    setError('');
    try {
      const detail = await hotelService.get(hotel._id);
      const h = detail.hotel;
      setEditing(h);
      setRooms(detail.rooms || []);
      setForm({
        nameFr: h.name?.fr || '',
        nameEn: h.name?.en || '',
        nameAr: h.name?.ar || '',
        descriptionFr: h.description?.fr || '',
        descriptionEn: h.description?.en || '',
        descriptionAr: h.description?.ar || '',
        destinationId: h.destinationId?._id || h.destinationId || '',
        address: h.address || '',
        district: h.district || '',
        starRating: h.starRating || 4,
        guestRating: h.guestRating ?? 8.5,
        pricePerNight: h.pricePerNight || 100,
        amenities: h.amenities || [],
        tags: h.tags || [],
        coverImage: h.coverImage || '',
        imagesText: (detail.images || []).map((i) => i.url).join('\n'),
        latitude: h.latitude ?? '',
        longitude: h.longitude ?? '',
        checkInTime: h.checkInTime || '14:00',
        checkOutTime: h.checkOutTime || '11:00',
        freeCancellationDays: h.freeCancellationDays ?? 2,
        isFeatured: Boolean(h.isFeatured),
        isActive: Boolean(h.isActive),
      });
      setModalOpen(true);
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleAmenity = (key) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(key)
        ? prev.amenities.filter((a) => a !== key)
        : [...prev.amenities, key],
    }));
  };

  const toggleTag = (key) => {
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(key) ? prev.tags.filter((a) => a !== key) : [...prev.tags, key],
    }));
  };

  const handleSaveHotel = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const imageUrls = form.imagesText.split('\n').map((s) => s.trim()).filter(Boolean);
      const existingImages = editing?._id ? (await hotelService.get(editing._id)).images || [] : [];
      const payload = {
        name: { fr: form.nameFr, en: form.nameEn, ar: form.nameAr },
        description: { fr: form.descriptionFr, en: form.descriptionEn, ar: form.descriptionAr },
        destinationId: form.destinationId,
        address: form.address,
        district: form.district,
        starRating: Number(form.starRating),
        guestRating: Number(form.guestRating),
        pricePerNight: Number(form.pricePerNight),
        currency: 'TND',
        amenities: form.amenities,
        tags: form.tags,
        coverImage: form.coverImage,
        images: imageUrls.map((url) => {
          const existing = existingImages.find((img) => img.url === url);
          return { url, category: existing?.category || 'other', caption: existing?.caption || '' };
        }),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        checkInTime: form.checkInTime,
        checkOutTime: form.checkOutTime,
        freeCancellationDays: Number(form.freeCancellationDays),
        isFeatured: form.isFeatured,
        isActive: form.isActive,
      };
      const saved = editing
        ? await hotelService.update(editing._id, payload)
        : await hotelService.create(payload);
      setEditing(saved.hotel);
      setRooms(saved.rooms || []);
      if (!editing) {
        setForm((prev) => ({ ...prev, ...payload, imagesText: imageUrls.join('\n') }));
      }
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHotel = async (hotel) => {
    if (!window.confirm(t('manage.deleteHotelConfirm', `Supprimer définitivement « ${getLocalized(hotel.name, language)} » ?`))) return;
    try {
      await hotelService.remove(hotel._id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const openRoomCreate = () => {
    setEditingRoom(null);
    setRoomForm({ ...emptyRoomForm(), pricePerNight: form.pricePerNight || 150 });
    setRoomModalOpen(true);
  };

  const openRoomEdit = (room) => {
    setEditingRoom(room);
    setRoomForm({
      nameFr: room.name?.fr || '',
      nameEn: room.name?.en || '',
      nameAr: room.name?.ar || '',
      descriptionFr: room.description?.fr || '',
      descriptionEn: room.description?.en || '',
      descriptionAr: room.description?.ar || '',
      roomType: room.roomType || 'standard',
      capacity: room.capacity || 2,
      bedType: room.bedType || 'Lit double',
      sizeSqm: room.sizeSqm || 25,
      pricePerNight: room.pricePerNight || 100,
      totalRooms: room.totalRooms || 10,
      availableRooms: room.availableRooms ?? 10,
      isActive: room.isActive !== false,
    });
    setRoomModalOpen(true);
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    if (!editing?._id) {
      setError(t('manage.saveHotelFirst', 'Enregistrez d’abord l’hôtel avant d’ajouter des chambres.'));
      return;
    }
    setError('');
    setSaving(true);
    try {
      const payload = {
        name: { fr: roomForm.nameFr, en: roomForm.nameEn, ar: roomForm.nameAr },
        description: {
          fr: roomForm.descriptionFr,
          en: roomForm.descriptionEn,
          ar: roomForm.descriptionAr,
        },
        roomType: roomForm.roomType,
        capacity: Number(roomForm.capacity),
        bedType: roomForm.bedType,
        sizeSqm: Number(roomForm.sizeSqm),
        pricePerNight: Number(roomForm.pricePerNight),
        currency: 'TND',
        totalRooms: Number(roomForm.totalRooms),
        availableRooms: Number(roomForm.availableRooms),
        isActive: roomForm.isActive,
        amenities: [],
        images: [],
      };
      if (editingRoom) await hotelService.updateRoom(editingRoom._id, payload);
      else await hotelService.addRoom(editing._id, payload);
      const detail = await hotelService.get(editing._id);
      setRooms(detail.rooms || []);
      setRoomModalOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRoom = async (room) => {
    if (!window.confirm(t('manage.deleteRoomConfirm', 'Supprimer cette chambre ?'))) return;
    try {
      await hotelService.deleteRoom(room._id);
      const detail = await hotelService.get(editing._id);
      setRooms(detail.rooms || []);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('manage.searchHotel', 'Rechercher un hôtel, une ville, une adresse...')}
            className="input-field py-2 ps-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={load} className="btn-secondary py-2" title={t('common.retry')}>
            <RefreshCw className="h-4 w-4" />
          </button>
          <button type="button" onClick={openCreate} className="btn-primary py-2">
            <Plus className="h-4 w-4" />
            {t('manage.addHotel', 'Ajouter un hôtel')}
          </button>
        </div>
      </div>

      {error && !modalOpen && <ErrorAlert message={error} onRetry={load} />}

      {loading ? (
        <Spinner />
      ) : hotels.length === 0 ? (
        <EmptyState icon={Building2} title={t('common.noResults')} />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full min-w-[860px] text-start text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-start">{t('hotels.hotel', 'Hôtel')}</th>
                <th className="px-4 py-3 text-start">{t('hotels.destination', 'Destination')}</th>
                <th className="px-4 py-3 text-start">★</th>
                <th className="px-4 py-3 text-start">{t('manage.priceNight', 'Prix / nuit')}</th>
                <th className="px-4 py-3 text-start">{t('common.status')}</th>
                <th className="px-4 py-3 text-end">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {hotels.map((h) => (
                <tr key={h._id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <SmartImage src={h.coverImage} alt="" className="h-11 w-16 rounded-lg object-cover" />
                      <div className="min-w-0">
                        <p className="truncate font-bold text-brand-navy">{getLocalized(h.name, language)}</p>
                        <p className="truncate text-[11px] text-slate-500">{h.address}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {getLocalized(h.destinationId?.name, language)}
                    <span className="block text-[11px] text-slate-400">{getLocalized(h.destinationId?.country, language)}</span>
                  </td>
                  <td className="px-4 py-3 text-xs font-bold text-amber-500">{h.starRating}★</td>
                  <td className="px-4 py-3 font-bold text-brand-navy">
                    {formatCurrency(h.pricePerNight, h.currency || 'TND', language)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${h.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {h.isActive ? t('manage.active', 'Actif') : t('manage.inactive', 'Inactif')}
                      </span>
                      {h.isFeatured && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                          {t('hotels.featured', 'Coup de cœur')}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <button type="button" onClick={() => openEdit(h)} className="btn-secondary px-2.5 py-1 text-xs">
                        <Edit3 className="h-3.5 w-3.5" /> {t('common.edit')}
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDeleteHotel(h)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                            title={t('common.delete')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Hotel modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t('manage.editHotel', 'Modifier l’hôtel') : t('manage.newHotel', 'Nouvel hôtel')}
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleSaveHotel} className="space-y-4">
          {error && <ErrorAlert message={error} />}
          <p className="rounded-xl bg-sky-50 px-3 py-2 text-[11px] font-medium text-brand-navy">
            {t('manage.allLanguagesRequired', 'Les champs FR / EN / AR sont requis. Tous les prix sont enregistrés en TND.')}
          </p>

          <div className="grid gap-2 sm:grid-cols-3">
            <input required placeholder="Nom (FR)" className={inputClass} value={form.nameFr} onChange={(e) => setForm({ ...form, nameFr: e.target.value })} />
            <input required placeholder="Name (EN)" className={inputClass} value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
            <input required placeholder="الاسم (AR)" dir="rtl" className={inputClass} value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <select required className={inputClass} value={form.destinationId} onChange={(e) => setForm({ ...form, destinationId: e.target.value })}>
              <option value="">{t('manage.selectDestination', 'Sélectionner une destination...')}</option>
              {destinations.map((d) => (
                <option key={d._id} value={d._id}>{getLocalized(d.name, language)} — {getLocalized(d.country, language)}</option>
              ))}
            </select>
            <input required placeholder={t('manage.address', 'Adresse exacte')} className={inputClass} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>

          <div className="grid gap-2 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.district', 'Quartier')}</label>
              <input className={inputClass} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.stars', 'Étoiles')}</label>
              <select className={inputClass} value={form.starRating} onChange={(e) => setForm({ ...form, starRating: e.target.value })}>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} ★</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.guestRating', 'Note clients /10')}</label>
              <input type="number" step="0.1" min="0" max="10" className={inputClass} value={form.guestRating} onChange={(e) => setForm({ ...form, guestRating: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.priceNight', 'Prix / nuit (TND)')}</label>
              <input required type="number" min="1" step="0.01" className={inputClass} value={form.pricePerNight} onChange={(e) => setForm({ ...form, pricePerNight: e.target.value })} />
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <textarea required rows={2} placeholder="Description (FR)" className={inputClass} value={form.descriptionFr} onChange={(e) => setForm({ ...form, descriptionFr: e.target.value })} />
            <textarea required rows={2} placeholder="Description (EN)" className={inputClass} value={form.descriptionEn} onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })} />
            <textarea required rows={2} placeholder="الوصف (AR)" dir="rtl" className={inputClass} value={form.descriptionAr} onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })} />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-bold text-brand-navy">{t('hotels.amenities', 'Équipements')}</p>
              <div className="flex flex-wrap gap-1.5">
                {AMENITY_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleAmenity(key)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                      form.amenities.includes(key)
                        ? 'border-brand-cyan bg-brand-cyan text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-brand-cyan'
                    }`}
                  >
                    {t(`amenities.${key}`, key)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-bold text-brand-navy">{t('manage.tags', 'Thématiques')}</p>
              <div className="flex flex-wrap gap-1.5">
                {TAGS_LIST.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleTag(key)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                      form.tags.includes(key)
                        ? 'border-brand-navy bg-brand-navy text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-brand-navy'
                    }`}
                  >
                    {t(`tags.${key}`, key)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.coverImage', 'Image de couverture (URL HTTPS)')}</label>
              <input required type="url" placeholder="https://images.unsplash.com/..." className={inputClass} value={form.coverImage} onChange={(e) => setForm({ ...form, coverImage: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.galleryImages', 'Galerie — une URL par ligne')}</label>
              <textarea rows={2} placeholder="https://..." className={inputClass} value={form.imagesText} onChange={(e) => setForm({ ...form, imagesText: e.target.value })} />
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.latitude', 'Latitude')}</label>
              <input required type="number" step="any" min="-90" max="90" className={inputClass} value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.longitude', 'Longitude')}</label>
              <input required type="number" step="any" min="-180" max="180" className={inputClass} value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.checkInTime', 'Check-in')}</label>
              <input className={inputClass} value={form.checkInTime} onChange={(e) => setForm({ ...form, checkInTime: e.target.value })} placeholder="14:00" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.checkOutTime', 'Check-out')}</label>
              <input className={inputClass} value={form.checkOutTime} onChange={(e) => setForm({ ...form, checkOutTime: e.target.value })} placeholder="11:00" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.freeCancelDays', 'Annul. gratuite (jours)')}</label>
              <input type="number" min="0" max="60" className={inputClass} value={form.freeCancellationDays} onChange={(e) => setForm({ ...form, freeCancellationDays: e.target.value })} />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs font-semibold">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
              {t('manage.active', 'Actif')}
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
              {t('manage.featured', 'Mis en avant')}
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

        {/* Rooms section */}
        {editing && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h4 className="flex items-center gap-2 font-display text-sm font-extrabold text-brand-navy">
                <BedDouble className="h-4 w-4 text-brand-cyan" />
                {t('manage.roomsTitle', 'Types de chambres')} ({rooms.length})
              </h4>
              <button type="button" onClick={openRoomCreate} className="btn-primary py-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" /> {t('manage.addRoom', 'Ajouter une chambre')}
              </button>
            </div>
            {rooms.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                {t('manage.noRoomsYet', 'Aucune chambre. Ajoutez au moins un type de chambre pour rendre l’hôtel réservable.')}
              </p>
            ) : (
              <div className="space-y-2">
                {rooms.map((room) => (
                  <div key={room._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-brand-navy">{getLocalized(room.name, language)}</p>
                      <p className="text-slate-500">
                        {room.roomType} · {room.capacity} {t('hotels.guestsShort', 'pers.')} · {room.bedType} · {room.sizeSqm} m² ·{' '}
                        {room.availableRooms}/{room.totalRooms} {t('manage.available', 'dispo.')} ·{' '}
                        {formatCurrency(room.pricePerNight, room.currency || 'TND', language)} / {t('hotels.night', 'nuit')}
                        {room.isActive === false && ` · ${t('manage.inactive', 'Inactif')}`}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => openRoomEdit(room)} className="btn-secondary px-2.5 py-1 text-[11px]">
                        {t('common.edit')}
                      </button>
                      <button type="button" onClick={() => handleDeleteRoom(room)} className="rounded-lg border border-red-200 px-2 py-1 text-red-600 hover:bg-red-50">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Room modal */}
      <Modal
        open={roomModalOpen}
        onClose={() => setRoomModalOpen(false)}
        title={editingRoom ? t('manage.editRoom', 'Modifier la chambre') : t('manage.newRoom', 'Nouvelle chambre')}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveRoom} className="space-y-3">
          {error && <ErrorAlert message={error} />}
          <div className="grid gap-2 sm:grid-cols-3">
            <input required placeholder="Nom chambre (FR)" className={inputClass} value={roomForm.nameFr} onChange={(e) => setRoomForm({ ...roomForm, nameFr: e.target.value })} />
            <input required placeholder="Room name (EN)" className={inputClass} value={roomForm.nameEn} onChange={(e) => setRoomForm({ ...roomForm, nameEn: e.target.value })} />
            <input required placeholder="اسم الغرفة (AR)" dir="rtl" className={inputClass} value={roomForm.nameAr} onChange={(e) => setRoomForm({ ...roomForm, nameAr: e.target.value })} />
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <textarea required rows={2} placeholder="Description (FR)" className={inputClass} value={roomForm.descriptionFr} onChange={(e) => setRoomForm({ ...roomForm, descriptionFr: e.target.value })} />
            <textarea required rows={2} placeholder="Description (EN)" className={inputClass} value={roomForm.descriptionEn} onChange={(e) => setRoomForm({ ...roomForm, descriptionEn: e.target.value })} />
            <textarea required rows={2} placeholder="الوصف (AR)" dir="rtl" className={inputClass} value={roomForm.descriptionAr} onChange={(e) => setRoomForm({ ...roomForm, descriptionAr: e.target.value })} />
          </div>
          <div className="grid gap-2 sm:grid-cols-4">
            <select className={inputClass} value={roomForm.roomType} onChange={(e) => setRoomForm({ ...roomForm, roomType: e.target.value })}>
              {ROOM_TYPES.map((rt) => <option key={rt} value={rt}>{rt}</option>)}
            </select>
            <input required type="number" min="1" max="10" placeholder="Capacité" className={inputClass} value={roomForm.capacity} onChange={(e) => setRoomForm({ ...roomForm, capacity: e.target.value })} />
            <input required placeholder="Type de lit" className={inputClass} value={roomForm.bedType} onChange={(e) => setRoomForm({ ...roomForm, bedType: e.target.value })} />
            <input required type="number" min="1" placeholder="Surface m²" className={inputClass} value={roomForm.sizeSqm} onChange={(e) => setRoomForm({ ...roomForm, sizeSqm: e.target.value })} />
          </div>
          <div className="grid gap-2 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.priceNight', 'Prix / nuit (TND)')}</label>
              <input required type="number" min="1" step="0.01" className={inputClass} value={roomForm.pricePerNight} onChange={(e) => setRoomForm({ ...roomForm, pricePerNight: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.totalRooms', 'Total chambres')}</label>
              <input required type="number" min="1" className={inputClass} value={roomForm.totalRooms} onChange={(e) => setRoomForm({ ...roomForm, totalRooms: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.availableRooms', 'Disponibles')}</label>
              <input required type="number" min="0" className={inputClass} value={roomForm.availableRooms} onChange={(e) => setRoomForm({ ...roomForm, availableRooms: e.target.value })} />
            </div>
            <label className="mt-5 inline-flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={roomForm.isActive} onChange={(e) => setRoomForm({ ...roomForm, isActive: e.target.checked })} />
              {t('manage.active', 'Actif')}
            </label>
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? t('common.loading') : t('common.save')}
          </button>
        </form>
      </Modal>
    </div>
  );
};

/* ============================ FLIGHTS ============================ */

export const ManageFlightsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [flights, setFlights] = useState([]);
  const [airlines, setAirlines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyFlightForm());
  const [saving, setSaving] = useState(false);
  const PAGE_SIZE = 20;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [fRes, aRes] = await Promise.all([
        flightService.list({ includeInactive: 'true', limit: 1000, sort: 'departure_asc' }),
        flightService.airlines().catch(() => []),
      ]);
      setFlights(fRes.data || []);
      setAirlines(aRes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return flights.filter((f) => {
      if (stateFilter === 'active' && !f.isActive) return false;
      if (stateFilter === 'inactive' && f.isActive) return false;
      if (stateFilter === 'demo' && !f.isDemo) return false;
      if (stateFilter === 'live' && f.isDemo) return false;
      if (!q) return true;
      const hay = `${f.flightNumber} ${f.originCode} ${f.destinationCode} ${getLocalized(f.originCity, language)} ${getLocalized(f.destinationCity, language)} ${f.airlineId?.name || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [flights, search, stateFilter, language]);

  useEffect(() => {
    setPage(1);
  }, [search, stateFilter]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  const openCreate = () => {
    setEditing(null);
    setForm(emptyFlightForm(airlines[0]?._id || ''));
    setModalOpen(true);
  };

  const openEdit = (f) => {
    setEditing(f);
    setForm({
      flightNumber: f.flightNumber || '',
      airlineId: f.airlineId?._id || f.airlineId || '',
      originCode: f.originCode || '',
      originCityFr: f.originCity?.fr || '',
      originCityEn: f.originCity?.en || '',
      originCityAr: f.originCity?.ar || '',
      originAirport: f.originAirport || '',
      destinationCode: f.destinationCode || '',
      destinationCityFr: f.destinationCity?.fr || '',
      destinationCityEn: f.destinationCity?.en || '',
      destinationCityAr: f.destinationCity?.ar || '',
      destinationAirport: f.destinationAirport || '',
      departureTime: toLocalInput(f.departureTime),
      arrivalTime: toLocalInput(f.arrivalTime),
      durationMinutes: f.durationMinutes || 120,
      stops: f.stops ?? 0,
      stopoverCity: f.stopoverCity || '',
      cabinClass: f.cabinClass || 'economy',
      price: f.price || 0,
      totalSeats: f.totalSeats || 100,
      availableSeats: f.availableSeats ?? 100,
      baggageIncluded: f.baggageIncluded || '',
      refundable: Boolean(f.refundable),
      isDemo: f.isDemo !== false,
      isActive: f.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleTimesChange = (field, value) => {
    const next = { ...form, [field]: value };
    if (next.departureTime && next.arrivalTime) {
      const diff = Math.round((new Date(next.arrivalTime) - new Date(next.departureTime)) / 60000);
      if (diff > 0) next.durationMinutes = diff;
    }
    setForm(next);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        flightNumber: form.flightNumber.toUpperCase(),
        airlineId: form.airlineId,
        originCode: form.originCode.toUpperCase(),
        originCity: { fr: form.originCityFr, en: form.originCityEn, ar: form.originCityAr },
        originAirport: form.originAirport,
        destinationCode: form.destinationCode.toUpperCase(),
        destinationCity: { fr: form.destinationCityFr, en: form.destinationCityEn, ar: form.destinationCityAr },
        destinationAirport: form.destinationAirport,
        departureTime: new Date(form.departureTime).toISOString(),
        arrivalTime: new Date(form.arrivalTime).toISOString(),
        durationMinutes: Number(form.durationMinutes),
        stops: Number(form.stops),
        stopoverCity: form.stopoverCity,
        cabinClass: form.cabinClass,
        price: Number(form.price),
        currency: 'TND',
        totalSeats: Number(form.totalSeats),
        availableSeats: Number(form.availableSeats),
        baggageIncluded: form.baggageIncluded,
        refundable: form.refundable,
        isDemo: form.isDemo,
        isActive: form.isActive,
      };
      if (editing) await flightService.update(editing._id, payload);
      else await flightService.create(payload);
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (flight) => {
    if (!window.confirm(t('manage.deleteFlightConfirm', `Supprimer le vol ${flight.flightNumber} ?`))) return;
    try {
      await flightService.remove(flight._id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('manage.searchFlight', 'N° vol, ville, compagnie...')}
              className="input-field py-2 ps-9"
            />
          </div>
          <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} className="input-field py-2 sm:w-44">
            <option value="all">{t('common.all', 'Tous')} ({flights.length})</option>
            <option value="active">{t('manage.active', 'Actifs')}</option>
            <option value="inactive">{t('manage.inactive', 'Inactifs')}</option>
            <option value="demo">{t('common.demoBadge', 'Démo')}</option>
            <option value="live">{t('manage.live', 'Live API')}</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={load} className="btn-secondary py-2" title={t('common.retry')}>
            <RefreshCw className="h-4 w-4" />
          </button>
          <button type="button" onClick={openCreate} className="btn-primary py-2">
            <Plus className="h-4 w-4" />
            {t('manage.addFlight', 'Ajouter un vol')}
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
        <Plane className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{t('manage.flightsAdminNote', 'Les vols créés dans l’administration sont marqués « Démo » par défaut. Sans clé FLIGHT_API_KEY / FLIGHT_API_URL, aucune disponibilité réelle n’est affichée. Tarifs en TND.')}</span>
      </div>

      {error && !modalOpen && <ErrorAlert message={error} onRetry={load} />}

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Plane} title={t('common.noResults')} />
      ) : (
        <>
          <div className="card-surface overflow-x-auto">
            <table className="w-full min-w-[960px] text-start text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-start">{t('manage.flight', 'Vol')}</th>
                  <th className="px-4 py-3 text-start">{t('manage.route', 'Trajet')}</th>
                  <th className="px-4 py-3 text-start">{t('manage.departure', 'Départ')}</th>
                  <th className="px-4 py-3 text-start">{t('manage.cabin', 'Classe')}</th>
                  <th className="px-4 py-3 text-start">{t('manage.price', 'Prix TND')}</th>
                  <th className="px-4 py-3 text-start">{t('manage.seats', 'Sièges')}</th>
                  <th className="px-4 py-3 text-start">{t('common.status')}</th>
                  <th className="px-4 py-3 text-end">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paged.map((f) => (
                  <tr key={f._id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-bold text-brand-navy">{f.flightNumber}</p>
                      <p className="text-[11px] text-slate-500">{f.airlineId?.name || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-bold text-brand-navy">{f.originCode} → {f.destinationCode}</span>
                      <span className="block text-[11px] text-slate-500">
                        {getLocalized(f.originCity, language)} → {getLocalized(f.destinationCity, language)}
                        {f.stops > 0 ? ` · ${f.stops} ${t('flights.stops', 'escale(s)')}` : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDateTime(f.departureTime, language)}</td>
                    <td className="px-4 py-3 text-xs">{cabinClassLabel(f.cabinClass, t)}</td>
                    <td className="px-4 py-3 text-xs font-bold text-brand-navy">
                      {formatCurrency(f.price, f.currency || 'TND', language)}
                    </td>
                    <td className="px-4 py-3 text-xs">{f.availableSeats}/{f.totalSeats}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${f.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          {f.isActive ? t('manage.active', 'Actif') : t('manage.inactive', 'Inactif')}
                        </span>
                        {f.isDemo && (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                            {t('common.demoBadge', 'Démo')}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button type="button" onClick={() => openEdit(f)} className="btn-secondary px-2.5 py-1 text-xs">
                          <Edit3 className="h-3.5 w-3.5" /> {t('common.edit')}
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDelete(f)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                            title={t('common.delete')}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              {filtered.length} {t('manage.flightsFound', 'vol(s) trouvé(s)')} · {t('manage.page', 'Page')} {page}/{totalPages}
            </span>
            <div className="flex gap-1.5">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-secondary px-3 py-1 text-xs disabled:opacity-40">
                {t('common.previous', 'Précédent')}
              </button>
              <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="btn-secondary px-3 py-1 text-xs disabled:opacity-40">
                {t('common.next', 'Suivant')}
              </button>
            </div>
          </div>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t('manage.editFlight', 'Modifier le vol') : t('manage.newFlight', 'Nouveau vol')}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-3">
          {error && <ErrorAlert message={error} />}
          <p className="rounded-xl bg-sky-50 px-3 py-2 text-[11px] font-medium text-brand-navy">
            {t('manage.allLanguagesRequired', 'Les champs FR / EN / AR sont requis. Tous les prix sont enregistrés en TND.')}
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <input required placeholder="N° vol (ex: TU202)" className={inputClass} value={form.flightNumber} onChange={(e) => setForm({ ...form, flightNumber: e.target.value })} />
            <select required className={inputClass} value={form.airlineId} onChange={(e) => setForm({ ...form, airlineId: e.target.value })}>
              <option value="">{t('manage.selectAirline', 'Compagnie...')}</option>
              {airlines.map((a) => (
                <option key={a._id} value={a._id}>{a.name} ({a.iataCode})</option>
              ))}
            </select>
            <select className={inputClass} value={form.cabinClass} onChange={(e) => setForm({ ...form, cabinClass: e.target.value })}>
              <option value="economy">{t('flights.economy', 'Économique')}</option>
              <option value="business">{t('flights.business', 'Affaires')}</option>
              <option value="first">{t('flights.first', 'Première')}</option>
            </select>
          </div>

          <div className="grid gap-2 sm:grid-cols-4">
            <input required maxLength={3} placeholder="Code départ (TUN)" className={inputClass} value={form.originCode} onChange={(e) => setForm({ ...form, originCode: e.target.value.toUpperCase() })} />
            <input required placeholder="Ville départ FR" className={inputClass} value={form.originCityFr} onChange={(e) => setForm({ ...form, originCityFr: e.target.value })} />
            <input required placeholder="City EN" className={inputClass} value={form.originCityEn} onChange={(e) => setForm({ ...form, originCityEn: e.target.value })} />
            <input required placeholder="المدينة AR" dir="rtl" className={inputClass} value={form.originCityAr} onChange={(e) => setForm({ ...form, originCityAr: e.target.value })} />
          </div>
          <input required placeholder={t('manage.originAirport', 'Aéroport de départ')} className={inputClass} value={form.originAirport} onChange={(e) => setForm({ ...form, originAirport: e.target.value })} />

          <div className="grid gap-2 sm:grid-cols-4">
            <input required maxLength={3} placeholder="Code arrivée (IST)" className={inputClass} value={form.destinationCode} onChange={(e) => setForm({ ...form, destinationCode: e.target.value.toUpperCase() })} />
            <input required placeholder="Ville arrivée FR" className={inputClass} value={form.destinationCityFr} onChange={(e) => setForm({ ...form, destinationCityFr: e.target.value })} />
            <input required placeholder="City EN" className={inputClass} value={form.destinationCityEn} onChange={(e) => setForm({ ...form, destinationCityEn: e.target.value })} />
            <input required placeholder="المدينة AR" dir="rtl" className={inputClass} value={form.destinationCityAr} onChange={(e) => setForm({ ...form, destinationCityAr: e.target.value })} />
          </div>
          <input required placeholder={t('manage.destAirport', 'Aéroport d’arrivée')} className={inputClass} value={form.destinationAirport} onChange={(e) => setForm({ ...form, destinationAirport: e.target.value })} />

          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.departureDateTime', 'Départ (date & heure)')}</label>
              <input required type="datetime-local" className={inputClass} value={form.departureTime} onChange={(e) => handleTimesChange('departureTime', e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.arrivalDateTime', 'Arrivée (date & heure)')}</label>
              <input required type="datetime-local" className={inputClass} value={form.arrivalTime} onChange={(e) => handleTimesChange('arrivalTime', e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.duration', 'Durée (min)')}</label>
              <input required type="number" min="30" className={inputClass} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.stops', 'Escales')}</label>
              <input type="number" min="0" max="4" className={inputClass} value={form.stops} onChange={(e) => setForm({ ...form, stops: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.stopoverCity', 'Ville escale')}</label>
              <input className={inputClass} value={form.stopoverCity} onChange={(e) => setForm({ ...form, stopoverCity: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.price', 'Prix (TND)')}</label>
              <input required type="number" min="1" step="0.01" className={inputClass} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.baggage', 'Bagages inclus')}</label>
              <input className={inputClass} value={form.baggageIncluded} onChange={(e) => setForm({ ...form, baggageIncluded: e.target.value })} />
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.totalSeats', 'Sièges totaux')}</label>
              <input required type="number" min="1" className={inputClass} value={form.totalSeats} onChange={(e) => setForm({ ...form, totalSeats: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('manage.availableSeats', 'Sièges disponibles')}</label>
              <input required type="number" min="0" className={inputClass} value={form.availableSeats} onChange={(e) => setForm({ ...form, availableSeats: e.target.value })} />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs font-semibold">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
              {t('manage.active', 'Actif')}
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.refundable} onChange={(e) => setForm({ ...form, refundable: e.target.checked })} />
              {t('flights.refundable', 'Remboursable')}
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.isDemo} onChange={(e) => setForm({ ...form, isDemo: e.target.checked })} />
              {t('manage.demoFlight', 'Vol de démonstration')}
            </label>
          </div>

          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="btn-primary flex-1">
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

/* ============================ RESERVATIONS ============================ */

export const ManageReservationsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [tab, setTab] = useState('hotel');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [hotelItems, setHotelItems] = useState([]);
  const [flightItems, setFlightItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { status: statusFilter || undefined, search: search || undefined, limit: 100 };
      const [h, f] = await Promise.all([
        hotelReservationService.listAll(params),
        flightReservationService.listAll(params),
      ]);
      setHotelItems(h.data || []);
      setFlightItems(f.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const updateStatus = async (kind, id, status) => {
    setBusyId(id);
    setError('');
    try {
      if (kind === 'hotel') await hotelReservationService.updateStatus(id, { status });
      else await flightReservationService.updateStatus(id, { status });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const items = tab === 'hotel' ? hotelItems : flightItems;

  const actionButtons = (kind, item) => {
    const buttons = [];
    const disabled = busyId === item._id;
    if (item.status === 'pending') {
      buttons.push(
        <button key="confirm" type="button" disabled={disabled} onClick={() => updateStatus(kind, item._id, 'confirmed')} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
          {t('manage.confirm', 'Confirmer')}
        </button>,
        <button key="reject" type="button" disabled={disabled} onClick={() => updateStatus(kind, item._id, 'rejected')} className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700 disabled:opacity-50">
          {t('manage.reject', 'Refuser')}
        </button>
      );
    }
    if (item.status === 'confirmed') {
      buttons.push(
        <button key="complete" type="button" disabled={disabled} onClick={() => updateStatus(kind, item._id, 'completed')} className="rounded-lg bg-brand-cyan px-2.5 py-1 text-[11px] font-bold text-white hover:bg-brand-navy disabled:opacity-50">
          {t('manage.complete', 'Terminer')}
        </button>,
        <button key="cancel" type="button" disabled={disabled} onClick={() => updateStatus(kind, item._id, 'cancelled')} className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">
          {t('common.cancel', 'Annuler')}
        </button>
      );
    }
    if (buttons.length === 0) {
      buttons.push(
        <span key="locked" className="text-[11px] font-semibold text-slate-400">
          {t('manage.noAction', 'Aucune action')}
        </span>
      );
    }
    return buttons;
  };

  return (
    <div className="space-y-4">
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('hotel')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${tab === 'hotel' ? 'bg-brand-navy text-white' : 'text-slate-600'}`}
          >
            <Building2 className="me-1 inline h-3.5 w-3.5" />
            {t('nav.hotels', 'Hôtels')} ({hotelItems.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('flight')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${tab === 'flight' ? 'bg-brand-navy text-white' : 'text-slate-600'}`}
          >
            <Plane className="me-1 inline h-3.5 w-3.5" />
            {t('nav.flights', 'Vols')} ({flightItems.length})
          </button>
        </div>
        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('manage.searchReservation', 'Réf., client, email...')}
              className="input-field py-2 ps-9"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field py-2 sm:w-44">
            <option value="">{t('common.all', 'Tous les statuts')}</option>
            {['pending', 'confirmed', 'completed', 'rejected', 'cancelled'].map((s) => (
              <option key={s} value={s}>{t(`statuses.${s}`, s)}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <ErrorAlert message={error} onRetry={load} />}

      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState icon={Calendar} title={t('common.noResults')} />
      ) : (
        <div className="space-y-3">
          {items.map((r) => {
            const payment = r.latestPayment;
            const client = r.userId
              ? `${r.userId.firstName || ''} ${r.userId.lastName || ''}`.trim() || r.userId.email
              : r.contactInfo?.fullName || '—';
            const clientEmail = r.userId?.email || r.contactInfo?.email || '';
            if (tab === 'hotel') {
              const hotelName = getLocalized(r.hotelId?.name, language) || '—';
              const roomName = getLocalized(r.roomId?.name, language) || '—';
              return (
                <div key={r._id} className="card-surface p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-brand-cyan">{r.reservationRef}</span>
                        <StatusBadge status={r.status} />
                        {payment && <StatusBadge status={payment.status} />}
                        <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-brand-cyan">
                          {payment ? `TND` : t('manage.unpaid', 'Non payé')}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-base font-bold text-brand-navy">{hotelName}</h3>
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                        <span><MapPin className="me-1 inline h-3 w-3" />{r.hotelId?.address || '—'}</span>
                        <span>{roomName}</span>
                      </p>
                      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span>{formatDate(r.checkIn, language)} → {formatDate(r.checkOut, language)}</span>
                        <span>{r.nights} {t('hotels.nights', 'nuit(s)')}</span>
                        <span>{r.guests} {t('hotels.guestsShort', 'pers.')} · {r.rooms} {t('hotels.roomsLabel', 'ch.')}</span>
                      </p>
                      <p className="mt-1.5 text-xs text-slate-500">
                        {t('manage.client', 'Client')}: <strong className="text-slate-700">{client}</strong> {clientEmail && `· ${clientEmail}`}
                        {r.contactInfo?.phone ? ` · ${r.contactInfo.phone}` : ''}
                      </p>
                      {r.specialRequests && (
                        <p className="mt-1 text-[11px] text-slate-500">
                          <strong>{t('hotels.specialRequests', 'Demandes spéciales')}:</strong> {r.specialRequests}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="font-display text-base font-extrabold text-brand-navy">
                        {formatCurrency(r.totalPrice, r.currency || 'TND', language)}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {formatCurrency(r.pricePerNight, r.currency || 'TND', language)} / {t('hotels.night', 'nuit')}
                      </span>
                      <div className="flex flex-wrap justify-end gap-1.5">{actionButtons('hotel', r)}</div>
                    </div>
                  </div>
                </div>
              );
            }
            const f = r.flightId || {};
            const airline = f.airlineId?.name || f.airlineId?.iataCode || '—';
            return (
              <div key={r._id} className="card-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-brand-cyan">{r.reservationRef}</span>
                      <StatusBadge status={r.status} />
                      {payment && <StatusBadge status={payment.status} />}
                      {f.isDemo && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          {t('common.demoBadge', 'Démo')}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-brand-navy">
                      {f.originCode || '—'} → {f.destinationCode || '—'} · {f.flightNumber || ''}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {airline} · {cabinClassLabel(r.cabinClass || f.cabinClass, t)} · {formatDateTime(f.departureTime, language)}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {r.passengers} {t('flights.passengers', 'passager(s)')}
                      {r.passengerNames?.length ? ` — ${r.passengerNames.join(', ')}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {t('manage.client', 'Client')}: <strong className="text-slate-700">{client}</strong> {clientEmail && `· ${clientEmail}`}
                      {r.contactInfo?.phone ? ` · ${r.contactInfo.phone}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="font-display text-base font-extrabold text-brand-navy">
                      {formatCurrency(r.totalPrice, r.currency || 'TND', language)}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {formatCurrency(r.unitPrice, r.currency || 'TND', language)} × {r.passengers}
                    </span>
                    <div className="flex flex-wrap justify-end gap-1.5">{actionButtons('flight', r)}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================ REVIEWS ============================ */

export const ManageReviewsPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [reviews, setReviews] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await reviewService.list({ all: 'true', status: statusFilter || undefined, limit: 100 });
      setReviews(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id, status) => {
    setBusyId(id);
    try {
      await reviewService.updateStatus(id, { status });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (review) => {
    if (!window.confirm(t('manage.deleteReviewConfirm', 'Supprimer définitivement cet avis ?'))) return;
    setBusyId(review._id);
    try {
      await reviewService.remove(review._id);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const TARGET_LABELS = {
    hotel: t('nav.hotels', 'Hôtel'),
    offer: t('nav.offers', 'Offre'),
    destination: t('nav.destinations', 'Destination'),
    flight: t('nav.flights', 'Vol'),
  };

  return (
    <div className="space-y-4">
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: '', label: t('common.all', 'Tous') },
            { id: 'published', label: t('manage.published', 'Publiés') },
            { id: 'pending', label: t('manage.pendingReview', 'En attente') },
            { id: 'hidden', label: t('manage.hidden', 'Masqués') },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                statusFilter === item.id ? 'bg-brand-navy text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500">{reviews.length} {t('manage.reviewsCount', 'avis')}</span>
      </div>

      {error && <ErrorAlert message={error} onRetry={load} />}

      {loading ? (
        <Spinner />
      ) : reviews.length === 0 ? (
        <EmptyState icon={Star} title={t('common.noResults')} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {reviews.map((r) => (
            <div key={r._id} className="card-surface flex flex-col p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    {TARGET_LABELS[r.targetType] || r.targetType}
                  </span>
                  <StatusBadge status={r.status} />
                  <span className="text-xs font-bold text-amber-500">{'★'.repeat(r.rating || 0)}</span>
                </div>
                <span className="text-[11px] text-slate-400">{formatDate(r.createdAt, language)}</span>
              </div>
              <p className="mt-2 text-sm font-bold text-brand-navy">
                {r.authorName || `${r.userId?.firstName || ''} ${r.userId?.lastName || ''}`.trim() || 'Client'}
              </p>
              {r.title && <p className="mt-0.5 text-xs font-semibold text-slate-700">{r.title}</p>}
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600">{r.comment}</p>
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                {r.status !== 'published' && (
                  <button type="button" disabled={busyId === r._id} onClick={() => setStatus(r._id, 'published')} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
                    {t('manage.publish', 'Publier')}
                  </button>
                )}
                {r.status !== 'hidden' && (
                  <button type="button" disabled={busyId === r._id} onClick={() => setStatus(r._id, 'hidden')} className="rounded-lg bg-slate-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-700 disabled:opacity-50">
                    {t('manage.hide', 'Masquer')}
                  </button>
                )}
                <button type="button" disabled={busyId === r._id} onClick={() => remove(r)} className="ms-auto rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 disabled:opacity-50">
                  <Trash2 className="me-1 inline h-3 w-3" /> {t('common.delete', 'Supprimer')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
