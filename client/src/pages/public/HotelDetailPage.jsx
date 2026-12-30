import {
  ArrowLeft,
  Bath,
  BedDouble,
  Calendar,
  Check,
  ChevronRight,
  CreditCard,
  Heart,
  MapPin,
  Navigation,
  ShieldCheck,
  Star,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { HotelCard } from '../../components/catalog/HotelCard.jsx';
import { SmartImage } from '../../components/common/SmartImage.jsx';
import { ErrorAlert, Modal, Spinner, StatusBadge } from '../../components/common/UI.jsx';
import { MapView } from '../../components/map/MapView.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import {
  favoriteService,
  hotelReservationService,
  hotelService,
  reviewService,
} from '../../services/api.js';
import {
  AMENITY_KEYS,
  addDaysISO,
  countNights,
  formatCurrency,
  formatDate,
  formatNumberLocalized,
  getLocalized,
  todayISO,
} from '../../utils/format.js';

const makeIdemKey = () => {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return `htl-${crypto.randomUUID()}`;
  } catch {
    // Fall back when crypto.randomUUID is unavailable.
  }
  return `htl-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export const HotelDetailPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { idOrSlug } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const initialCheckIn = searchParams.get('checkIn') || addDaysISO(new Date(), 7);
  const initialCheckOut = searchParams.get('checkOut') || addDaysISO(checkInOrDefault(initialCheckIn), 3);

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [booking, setBooking] = useState({
    checkIn: initialCheckIn,
    checkOut: initialCheckOut,
    guests: searchParams.get('guests') || '2',
    rooms: searchParams.get('rooms') || '1',
    contactName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '',
    contactEmail: user?.email || '',
    contactPhone: user?.phone || '',
    specialRequests: '',
    paymentMethod: 'card_simulated',
  });
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favBusy, setFavBusy] = useState(false);

  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');
  const [reviewErr, setReviewErr] = useState('');

  const idempotencyRef = useRef(makeIdemKey());

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await hotelService.get(idOrSlug);
      setDetail(data);
      const rooms = data.rooms || [];
      setSelectedRoomId((prev) => {
        if (prev && rooms.some((r) => r._id === prev)) return prev;
        const available = rooms.find((r) => r.availableRooms > 0);
        return (available || rooms[0])?._id || '';
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [idOrSlug]);

  useEffect(() => {
    load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [load]);

  useEffect(() => {
    if (user && detail?.hotel?._id) {
      favoriteService
        .check('hotel', detail.hotel._id)
        .then((res) => setIsFavorite(Boolean(res?.isFavorite)))
        .catch(() => {});
    } else {
      setIsFavorite(false);
    }
  }, [user, detail?.hotel?._id]);

  useEffect(() => {
    if (user) {
      setBooking((prev) => ({
        ...prev,
        contactName: prev.contactName || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        contactEmail: prev.contactEmail || user.email || '',
        contactPhone: prev.contactPhone || user.phone || '',
      }));
    }
  }, [user]);

  const hotel = detail?.hotel;
  const rooms = detail?.rooms || [];
  const selectedRoom = rooms.find((r) => r._id === selectedRoomId) || rooms[0];

  const gallery = useMemo(() => {
    if (!hotel) return [];
    const items = [];
    const seen = new Set();
    const images = detail?.images || [];
    const add = (url, meta = {}) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      const matching = images.find((image) => (image.imageUrl || image.url) === url) || {};
      items.push({
        url,
        imageSource: meta.imageSource || matching.imageSource || 'existing',
        isOfficial: Boolean(meta.isOfficial ?? matching.isOfficial),
        attribution: meta.attribution || matching.attribution || '',
        imageType: meta.imageType || matching.imageType || matching.category || 'other',
      });
    };
    const primary = images.find((image) => image.isPrimary);
    if (primary) add(primary.imageUrl || primary.url, primary);
    add(hotel.coverImage);
    images.forEach((image) => add(image.imageUrl || image.url, image));
    return items;
  }, [hotel, detail?.images]);

  const nights = countNights(booking.checkIn, booking.checkOut);
  const guestsNum = Math.max(1, Number(booking.guests) || 1);
  const roomsNum = Math.max(1, Number(booking.rooms) || 1);
  const totalPrice = selectedRoom ? Number((selectedRoom.pricePerNight * Math.max(nights, 0) * roomsNum).toFixed(2)) : 0;

  const capacityOk = selectedRoom ? guestsNum <= selectedRoom.capacity * roomsNum : false;
  const availabilityOk = selectedRoom ? selectedRoom.availableRooms >= roomsNum : false;
  const datesOk = nights >= 1 && booking.checkIn >= todayISO();
  const canSubmit = Boolean(selectedRoom && datesOk && capacityOk && availabilityOk && booking.contactName.trim() && booking.contactEmail.trim() && !submitting);

  const toggleFavorite = async () => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    if (!hotel?._id) return;
    setFavBusy(true);
    try {
      if (isFavorite) {
        await favoriteService.removeItem('hotel', hotel._id);
        setIsFavorite(false);
      } else {
        await favoriteService.add('hotel', hotel._id);
        setIsFavorite(true);
      }
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setFavBusy(false);
    }
  };

  const handleReserve = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    if (!canSubmit) return;
    setSubmitting(true);
    setBookingError('');
    try {
      const res = await hotelReservationService.create({
        hotelId: hotel._id,
        roomId: selectedRoom._id,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        guests: guestsNum,
        rooms: roomsNum,
        contactInfo: {
          fullName: booking.contactName.trim(),
          email: booking.contactEmail.trim(),
          phone: booking.contactPhone.trim(),
        },
        specialRequests: booking.specialRequests.trim(),
        paymentMethod: booking.paymentMethod,
        idempotencyKey: idempotencyRef.current,
      });
      setConfirmation(res);
      idempotencyRef.current = makeIdemKey();
      load();
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    setReviewErr('');
    setReviewMsg('');
    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    setReviewBusy(true);
    try {
      await reviewService.create({
        targetType: 'hotel',
        targetId: hotel._id,
        rating: Number(reviewForm.rating),
        title: reviewForm.title.trim(),
        comment: reviewForm.comment.trim(),
        language,
      });
      setReviewMsg(t('hotels.reviewSuccess', 'Merci ! Votre avis a été publié.'));
      setReviewForm({ rating: 5, title: '', comment: '' });
      load();
    } catch (err) {
      setReviewErr(err.message);
    } finally {
      setReviewBusy(false);
    }
  };

  const mapMarkers = useMemo(() => {
    if (!hotel) return [];
    const markers = [];
    if (typeof hotel.latitude === 'number' && typeof hotel.longitude === 'number') {
      markers.push({
        id: 'hotel',
        lat: hotel.latitude,
        lng: hotel.longitude,
        title: getLocalized(hotel.name, language),
        subtitle: `${hotel.starRating}★ · ${hotel.address}`,
        address: hotel.address,
        image: hotel.coverImage || gallery[0]?.url,
        price: `${formatCurrency(hotel.lowestAvailablePrice ?? hotel.pricePerNight, hotel.currency || 'TND', language)} / ${t('hotels.night', 'nuit')}`,
        coords: `${hotel.latitude.toFixed(5)}, ${hotel.longitude.toFixed(5)}`,
        zoom: 15,
      });
    }
    (detail?.destination?.attractions || []).forEach((a, idx) => {
      markers.push({
        id: `attraction-${idx}`,
        lat: a.latitude,
        lng: a.longitude,
        title: getLocalized(a.name, language),
        subtitle: getLocalized(a.description, language),
        zoom: 14,
      });
    });
    (detail?.nearbyDestinations || []).forEach((d) => {
      markers.push({
        id: `dest-${d._id}`,
        lat: d.latitude,
        lng: d.longitude,
        title: getLocalized(d.name, language),
        subtitle: `${getLocalized(d.country, language)} · ${d.distanceKm} km`,
        image: d.coverImage,
        href: `/destinations/${d.slug}`,
        linkLabel: t('hotels.discoverDestination', 'Découvrir la destination'),
      });
    });
    return markers;
  }, [hotel, detail, gallery, language, t]);

  if (loading) return <div className="section-shell py-16"><Spinner /></div>;
  if (error || !hotel) {
    return (
      <div className="section-shell py-16">
        <ErrorAlert message={error || t('common.error', 'Une erreur est survenue.')} onRetry={load} />
        <Link to="/hotels" className="btn-secondary mt-5">
          <ArrowLeft className="h-4 w-4" />
          {t('hotels.backToHotels', 'Retour aux hôtels')}
        </Link>
      </div>
    );
  }

  const destinationName = getLocalized(hotel.destinationId?.name || detail?.destination?.name, language);
  const country = getLocalized(hotel.destinationId?.country || detail?.destination?.country, language);
  const name = getLocalized(hotel.name, language);
  const description = getLocalized(hotel.description, language);
  const cancellation = getLocalized(hotel.cancellationPolicy, language);
  const coords = `${Number(hotel.latitude).toFixed(5)}, ${Number(hotel.longitude).toFixed(5)}`;

  return (
    <div className="bg-brand-surface pb-16">
      <div className="section-shell pt-6">
        <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
          <Link to="/" className="hover:text-brand-cyan">{t('nav.home', 'Accueil')}</Link>
          <ChevronRight className="h-3 w-3" />
          <Link to="/hotels" className="hover:text-brand-cyan">{t('nav.hotels', 'Hôtels')}</Link>
          <ChevronRight className="h-3 w-3" />
          <Link to={`/hotels?destinationId=${hotel.destinationId?._id || detail?.destination?._id || ''}`} className="hover:text-brand-cyan">
            {destinationName}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-brand-navy">{name}</span>
        </nav>

        <div className="card-surface mb-6 overflow-hidden">
          <div className="flex flex-col gap-1.5 p-1.5 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setActiveImage(0);
                setGalleryOpen(true);
              }}
              className="relative h-64 overflow-hidden rounded-xl sm:h-[420px] sm:w-1/2 sm:shrink-0"
            >
              <SmartImage src={gallery[0]?.url} alt={name} className="h-full w-full object-cover transition duration-500 hover:scale-105" loading="eager" />
              <span className="absolute bottom-3 start-3 rounded-full bg-brand-navy/80 px-3 py-1 text-[11px] font-bold text-white backdrop-blur">
                {gallery.length} {t('hotels.photos', 'photos')}
              </span>
            </button>
            {gallery.length > 1 && (
              <div
                className={`hidden h-[420px] min-h-0 flex-1 gap-1.5 sm:grid ${
                  gallery.slice(1, 5).length <= 2 ? 'grid-cols-1' : 'grid-cols-2'
                } ${
                  gallery.slice(1, 5).length === 1 ? 'grid-rows-1' : 'grid-rows-2'
                }`}
              >
                {gallery.slice(1, 5).map((item, idx) => (
                  <button
                    key={`${item.url}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveImage(idx + 1);
                      setGalleryOpen(true);
                    }}
                    className={`relative h-[206px] min-h-0 overflow-hidden rounded-xl sm:h-full ${
                      gallery.slice(1, 5).length === 3 && idx === 0 ? 'row-span-2' : ''
                    }`}
                  >
                    <SmartImage src={item.url} alt={`${name} ${idx + 2}`} className="h-full w-full object-cover transition duration-500 hover:scale-105" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="card-surface p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-700">
                      {hotel.starRating} <Star className="h-3.5 w-3.5 fill-brand-amber text-brand-amber" />
                    </span>
                    {hotel.isFeatured && (
                      <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-brand-cyan">
                        {t('hotels.featured', 'Coup de cœur')}
                      </span>
                    )}
                    {Number(hotel.reviewCount) > 0 && Number(hotel.guestRating) >= 9 && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                        {t('hotels.exceptional', 'Exceptionnel')}
                      </span>
                    )}
                  </div>
                  <h1 className="mt-2 font-display text-2xl font-extrabold text-brand-navy sm:text-3xl">{name}</h1>
                  <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-600">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan" />
                    <span>
                      {hotel.address}
                      {hotel.district ? ` · ${hotel.district}` : ''}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {destinationName}{country ? `, ${country}` : ''} · GPS {coords}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {Number(hotel.reviewCount) > 0 && (
                    <div className="text-end">
                      <div className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-3 py-2 text-white">
                        <span className="font-display text-lg font-extrabold">{formatNumberLocalized(hotel.guestRating, 'en')}</span>
                        <span className="text-[10px] leading-tight text-sky-200">/ 10</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {hotel.reviewCount} {t('hotels.reviews', 'avis')}
                      </p>
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={favBusy}
                    onClick={toggleFavorite}
                    className={`rounded-xl border p-3 transition ${
                      isFavorite
                        ? 'border-red-200 bg-red-50 text-red-600'
                        : 'border-slate-200 text-slate-500 hover:border-red-200 hover:text-red-500'
                    }`}
                    title={isFavorite ? t('hotels.removeFavorite', 'Retirer des favoris') : t('hotels.addFavorite', 'Ajouter aux favoris')}
                  >
                    <Heart className={`h-5 w-5 ${isFavorite ? 'fill-red-500' : ''}`} />
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-5 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-1.5 text-slate-600">
                  <Calendar className="h-3.5 w-3.5 text-brand-cyan" />
                  {t('hotels.checkInFrom', 'Arrivée dès')} {hotel.checkInTime || '14:00'}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-1.5 text-slate-600">
                  <Calendar className="h-3.5 w-3.5 text-brand-cyan" />
                  {t('hotels.checkOutBefore', 'Départ avant')} {hotel.checkOutTime || '11:00'}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {t('hotels.freeCancelBefore', 'Annulation gratuite jusqu’à')} {hotel.freeCancellationDays ?? 2} {t('hotels.daysBefore', 'jours avant l’arrivée')}
                </span>
              </div>
            </div>

            <div className="card-surface p-6">
              <h2 className="font-display text-lg font-extrabold text-brand-navy">
                {t('hotels.aboutTitle', 'À propos de cet hôtel')}
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">{description}</p>
              {hotel.tags?.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {hotel.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-brand-cyan">
                      {t(`tags.${tag}`, tag)}
                    </span>
                  ))}
                </div>
              )}
              {cancellation && (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                  <p className="mb-1 font-bold text-brand-navy">{t('hotels.cancellationPolicy', 'Conditions d’annulation')}</p>
                  <p>{cancellation}</p>
                </div>
              )}
            </div>

            <div className="card-surface p-6">
              <h2 className="font-display text-lg font-extrabold text-brand-navy">
                {t('hotels.amenitiesTitle', 'Équipements & services')}
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {(hotel.amenities || []).map((a) => (
                  <div key={a} className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5 text-xs font-semibold text-slate-700">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-brand-cyan shadow-sm">
                      {a === 'wifi' ? <Wifi className="h-3.5 w-3.5" /> : a === 'spa' ? <Bath className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                    </span>
                    {AMENITY_KEYS.includes(a) ? t(`amenities.${a}`, a.replace(/_/g, ' ')) : a.replace(/_/g, ' ')}
                  </div>
                ))}
              </div>
            </div>

            <div className="card-surface p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-brand-navy">
                    {t('hotels.roomsTitle', 'Types de chambres & tarifs')}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {t('hotels.roomsSub', 'Choisissez une chambre : le total est calculé automatiquement selon vos dates et le nombre de chambres.')}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                {rooms.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                    {t('hotels.noRooms', 'Aucune chambre n’est configurée pour cet hôtel.')}
                  </div>
                ) : (
                  rooms.map((room) => {
                    const selected = selectedRoom?._id === room._id;
                    const roomName = getLocalized(room.name, language);
                    const roomDesc = getLocalized(room.description, language);
                    const soldOut = room.availableRooms < roomsNum;
                    return (
                      <div
                        key={room._id}
                        className={`rounded-2xl border p-4 transition ${
                          selected ? 'border-brand-cyan bg-sky-50/40 ring-2 ring-brand-sky/20' : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex-1">
                            <label className="flex cursor-pointer items-start gap-3">
                              <input
                                type="radio"
                                name="room"
                                checked={selected}
                                onChange={() => setSelectedRoomId(room._id)}
                                className="mt-1 h-4 w-4 text-brand-cyan focus:ring-brand-sky"
                              />
                              <div>
                                <p className="font-display text-sm font-bold text-brand-navy">{roomName}</p>
                                <p className="mt-1 text-xs text-slate-600">{roomDesc}</p>
                                <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                                  <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 shadow-sm">
                                    <Users className="h-3 w-3 text-brand-cyan" /> {room.capacity} {t('hotels.guestsShort', 'pers.')}
                                  </span>
                                  <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 shadow-sm">
                                    <BedDouble className="h-3 w-3 text-brand-cyan" /> {room.bedType}
                                  </span>
                                  {room.sizeSqm ? (
                                    <span className="rounded-md bg-white px-2 py-1 shadow-sm">{room.sizeSqm} m²</span>
                                  ) : null}
                                  <span className={`rounded-md px-2 py-1 font-semibold shadow-sm ${room.availableRooms > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
                                    {room.availableRooms > 0
                                      ? `${room.availableRooms} ${t('hotels.availableRooms', 'chambre(s) disponible(s)')}`
                                      : t('hotels.soldOut', 'Complet')}
                                  </span>
                                </div>
                              </div>
                            </label>
                          </div>
                          <div className="shrink-0 text-start sm:text-end">
                            <p className="font-display text-xl font-extrabold text-brand-navy">
                              {formatCurrency(room.pricePerNight, room.currency || 'TND', language)}
                            </p>
                            <p className="text-[11px] text-slate-500">{t('hotels.perNight', 'par nuit')}</p>
                            {selected && nights > 0 && (
                              <p className="mt-1 text-[11px] font-bold text-brand-cyan">
                                {formatCurrency(room.pricePerNight * nights * roomsNum, room.currency || 'TND', language)} · {nights} {t('hotels.nights', 'nuits')}
                              </p>
                            )}
                            {soldOut && (
                              <p className="mt-1 text-[10px] font-semibold text-red-500">
                                {t('hotels.insufficientForRooms', 'Insuffisant pour le nombre de chambres demandé')}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="card-surface p-6">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-brand-navy">
                    {t('hotels.locationTitle', 'Localisation exacte & alentours')}
                  </h2>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-brand-cyan" /> {hotel.address} ({coords})
                  </p>
                </div>
                <a
                  href={`https://www.openstreetmap.org/?mlat=${hotel.latitude}&mlon=${hotel.longitude}#map=16/${hotel.latitude}/${hotel.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary py-2 text-xs"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  {t('hotels.openOsm', 'Ouvrir dans OpenStreetMap')}
                </a>
              </div>
              <MapView markers={mapMarkers} center={[hotel.latitude, hotel.longitude]} zoom={14} height="h-96" scrollWheelZoom />

              <div className="mt-5 grid gap-5 md:grid-cols-2">
                <div>
                  <h3 className="text-sm font-bold text-brand-navy">
                    {t('hotels.nearbyDestinations', 'Destinations à proximité')}
                  </h3>
                  <div className="mt-2.5 space-y-2">
                    {(detail?.nearbyDestinations || []).length === 0 ? (
                      <p className="text-xs text-slate-500">{t('hotels.noNearby', 'Aucune destination référencée dans un rayon de 400 km.')}</p>
                    ) : (
                      detail.nearbyDestinations.map((d) => (
                        <Link
                          key={d._id}
                          to={`/destinations/${d.slug}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-2.5 text-xs transition hover:border-brand-cyan hover:bg-sky-50/40"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <SmartImage src={d.coverImage} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                            <span className="min-w-0">
                              <span className="block truncate font-bold text-brand-navy">{getLocalized(d.name, language)}</span>
                              <span className="text-slate-500">{getLocalized(d.country, language)}</span>
                            </span>
                          </span>
                          <span className="shrink-0 font-bold text-brand-cyan">{d.distanceKm} km</span>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-brand-navy">
                    {t('hotels.attractionsNearby', 'Sites touristiques de la destination')}
                  </h3>
                  <div className="mt-2.5 space-y-2">
                    {(detail?.destination?.attractions || []).length === 0 ? (
                      <p className="text-xs text-slate-500">{t('hotels.noAttractions', 'Aucun site touristique renseigné pour cette destination.')}</p>
                    ) : (
                      detail.destination.attractions.map((a, idx) => (
                        <div key={idx} className="rounded-xl border border-slate-200 p-2.5 text-xs">
                          <p className="font-bold text-brand-navy">{getLocalized(a.name, language)}</p>
                          <p className="mt-0.5 text-slate-500">{getLocalized(a.description, language)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="card-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-extrabold text-brand-navy">
                  {t('hotels.reviewsTitle', 'Avis des voyageurs')}
                </h2>
                {Number(hotel.reviewCount) > 0 && (
                  <span className="text-xs font-semibold text-slate-500">
                    {formatNumberLocalized(hotel.guestRating, 'en')}/10 · {hotel.reviewCount} {t('hotels.reviews', 'avis')}
                  </span>
                )}
              </div>

              <div className="mt-4 space-y-3">
                {(detail?.reviews || []).length === 0 ? (
                  <p className="text-sm text-slate-500">{t('hotels.noReviews', 'Aucun avis publié pour le moment. Soyez le premier à partager votre expérience.')}</p>
                ) : (
                  detail.reviews.map((r) => (
                    <div key={r._id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-0.5">
                            {Array.from({ length: r.rating }).map((_, i) => (
                              <Star key={i} className="h-3.5 w-3.5 fill-brand-amber text-brand-amber" />
                            ))}
                          </span>
                          <span className="text-xs font-bold text-brand-navy">{r.authorName || `${r.userId?.firstName || ''} ${r.userId?.lastName || ''}`}</span>
                        </div>
                        <span className="text-[11px] text-slate-400">{formatDate(r.createdAt, language)}</span>
                      </div>
                      {r.title && <p className="mt-2 text-sm font-bold text-brand-navy">{r.title}</p>}
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleReview} className="mt-6 rounded-2xl border border-slate-200 p-4">
                <h3 className="text-sm font-bold text-brand-navy">{t('hotels.writeReview', 'Laisser un avis')}</h3>
                {reviewMsg && <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{reviewMsg}</p>}
                {reviewErr && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{reviewErr}</p>}
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">{t('hotels.yourRating', 'Votre note')}</label>
                    <select
                      value={reviewForm.rating}
                      onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                      className="input-field py-2"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>{n} / 5</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">{t('hotels.reviewTitle', 'Titre (optionnel)')}</label>
                    <input
                      className="input-field py-2"
                      value={reviewForm.title}
                      onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                      maxLength={160}
                      placeholder={t('hotels.reviewTitlePh', 'Ex : Super séjour en famille')}
                    />
                  </div>
                </div>
                <textarea
                  required
                  minLength={3}
                  rows={3}
                  className="input-field mt-3"
                  placeholder={t('hotels.reviewCommentPh', 'Partagez votre expérience...')}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  maxLength={2000}
                />
                <button type="submit" disabled={reviewBusy} className="btn-primary mt-3 py-2">
                  {user ? t('hotels.publishReview', 'Publier mon avis') : t('hotels.loginToReview', 'Se connecter pour publier un avis')}
                </button>
              </form>
            </div>

            {(detail?.similarHotels || []).length > 0 && (
              <div>
                <h2 className="mb-3 font-display text-lg font-extrabold text-brand-navy">
                  {t('hotels.similar', 'Hôtels similaires à proximité')}
                </h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  {detail.similarHotels.map((h) => (
                    <HotelCard key={h._id} hotel={h} searchQuery={`checkIn=${booking.checkIn}&checkOut=${booking.checkOut}&guests=${booking.guests}&rooms=${booking.rooms}`} compact />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-4">
            <div className="sticky top-24">
              <form onSubmit={handleReserve} className="card-surface p-5">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      {t('hotels.fromPrice', 'À partir de')}
                    </p>
                    <p className="font-display text-2xl font-extrabold text-brand-navy">
                      {formatCurrency(selectedRoom?.pricePerNight ?? hotel.pricePerNight, selectedRoom?.currency || hotel.currency || 'TND', language)}
                    </p>
                    <p className="text-[11px] text-slate-400">{t('hotels.perNight', 'par nuit')}</p>
                  </div>
                  {Number(hotel.reviewCount) > 0 && (
                    <span className="rounded-lg bg-brand-navy px-2.5 py-1.5 text-xs font-extrabold text-white">
                      {formatNumberLocalized(hotel.guestRating, 'en')}/10
                    </span>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">{t('hotels.checkIn', 'Arrivée')}</label>
                    <input
                      type="date"
                      min={todayISO()}
                      value={booking.checkIn}
                      onChange={(e) => setBooking({ ...booking, checkIn: e.target.value })}
                      className="input-field py-2 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">{t('hotels.checkOut', 'Départ')}</label>
                    <input
                      type="date"
                      min={booking.checkIn || todayISO()}
                      value={booking.checkOut}
                      onChange={(e) => setBooking({ ...booking, checkOut: e.target.value })}
                      className="input-field py-2 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">{t('hotels.guests', 'Voyageurs')}</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={booking.guests}
                      onChange={(e) => setBooking({ ...booking, guests: e.target.value })}
                      className="input-field py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">{t('hotels.roomsLabel', 'Chambres')}</label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={booking.rooms}
                      onChange={(e) => setBooking({ ...booking, rooms: e.target.value })}
                      className="input-field py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">{t('hotels.roomType', 'Type de chambre')}</label>
                  <select
                    value={selectedRoom?._id || ''}
                    onChange={(e) => setSelectedRoomId(e.target.value)}
                    className="input-field py-2 text-xs"
                  >
                    {rooms.map((r) => (
                      <option key={r._id} value={r._id}>
                        {getLocalized(r.name, language)} — {formatCurrency(r.pricePerNight, r.currency || 'TND', language)} · {r.availableRooms} {t('hotels.availableShort', 'dispo')}
                      </option>
                    ))}
                  </select>
                </div>

                {!datesOk && (
                  <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700">
                    {t('hotels.invalidDates', 'La date de départ doit être postérieure à la date d’arrivée.')}
                  </p>
                )}
                {selectedRoom && !capacityOk && (
                  <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
                    {t('hotels.capacityExceeded', 'Capacité dépassée : cette chambre accueille')} {selectedRoom.capacity} {t('hotels.guestsPerRoom', 'personne(s) par chambre.')}
                  </p>
                )}
                {selectedRoom && !availabilityOk && (
                  <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
                    {t('hotels.insufficientRooms', 'Pas assez de chambres disponibles pour cette sélection.')}
                  </p>
                )}

                {nights > 0 && selectedRoom && (
                  <div className="mt-4 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>
                        {formatCurrency(selectedRoom.pricePerNight, selectedRoom.currency || 'TND', language)} × {nights} {t('hotels.nights', 'nuits')} × {roomsNum} {t('hotels.rooms', 'chambre(s)')}
                      </span>
                      <span>{formatCurrency(totalPrice, selectedRoom.currency || 'TND', language)}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-extrabold text-brand-navy">
                      <span>{t('hotels.estimatedTotal', 'Total estimé')}</span>
                      <span>{formatCurrency(totalPrice, selectedRoom.currency || 'TND', language)}</span>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      {t('hotels.totalNote', 'Le prix final est recalculé et vérifié par le serveur lors de la confirmation.')}
                    </p>
                  </div>
                )}

                <div className="mt-4 space-y-2.5">
                  <input
                    className="input-field py-2 text-xs"
                    placeholder={t('hotels.fullName', 'Nom complet')}
                    value={booking.contactName}
                    onChange={(e) => setBooking({ ...booking, contactName: e.target.value })}
                    required
                  />
                  <input
                    type="email"
                    className="input-field py-2 text-xs"
                    placeholder={t('auth.email', 'Adresse e-mail')}
                    value={booking.contactEmail}
                    onChange={(e) => setBooking({ ...booking, contactEmail: e.target.value })}
                    required
                  />
                  <input
                    className="input-field py-2 text-xs"
                    placeholder={t('auth.phone', 'Téléphone')}
                    value={booking.contactPhone}
                    onChange={(e) => setBooking({ ...booking, contactPhone: e.target.value })}
                  />
                  <select
                    className="input-field py-2 text-xs"
                    value={booking.paymentMethod}
                    onChange={(e) => setBooking({ ...booking, paymentMethod: e.target.value })}
                  >
                    <option value="card_simulated">{t('offerDetail.cardSimulated', 'Carte simulée (confirmation immédiate)')}</option>
                    <option value="bank_transfer">{t('offerDetail.bankTransfer', 'Virement bancaire (validation agent)')}</option>
                    <option value="agency_cash">{t('offerDetail.agencyCash', 'Paiement en agence (validation agent)')}</option>
                  </select>
                  <textarea
                    rows={2}
                    className="input-field py-2 text-xs"
                    placeholder={t('offerDetail.specialRequests', 'Demandes particulières')}
                    value={booking.specialRequests}
                    onChange={(e) => setBooking({ ...booking, specialRequests: e.target.value })}
                  />
                </div>

                {bookingError && (
                  <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    {bookingError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={user ? !canSubmit : submitting}
                  className="btn-primary mt-4 w-full"
                >
                  <CreditCard className="h-4 w-4" />
                  {user
                    ? submitting
                      ? t('common.loading', 'Chargement...')
                      : t('hotels.confirmReservation', 'Réserver maintenant')
                    : t('offerDetail.loginToBook', 'Connectez-vous pour réserver')}
                </button>
                <p className="mt-2 flex items-center justify-center gap-1 text-center text-[10px] text-slate-400">
                  <ShieldCheck className="h-3 w-3" />
                  {t('common.simulatedPaymentNote', 'Paiement simulé (MVP stage) : aucune carte réelle n’est débitée.')}
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>

      {galleryOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-brand-navy/95 backdrop-blur-sm" onClick={() => setGalleryOpen(false)}>
          <div className="flex items-center justify-between p-4 text-white" onClick={(e) => e.stopPropagation()}>
            <p className="text-sm font-bold">{name} — {activeImage + 1}/{gallery.length}</p>
            <button type="button" onClick={() => setGalleryOpen(false)} className="rounded-lg p-2 hover:bg-white/10">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex flex-1 items-center justify-center gap-4 px-4 pb-4" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setActiveImage((i) => (i - 1 + gallery.length) % gallery.length)}
              className="rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <SmartImage src={gallery[activeImage]?.url} alt={name} className="max-h-[75vh] max-w-[80vw] rounded-2xl object-contain shadow-2xl" />
            <button
              type="button"
              onClick={() => setActiveImage((i) => (i + 1) % gallery.length)}
              className="rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <div className="px-4 pb-2 text-center text-[11px] text-sky-100/75">
            {gallery[activeImage]?.isOfficial
              ? t('hotels.officialPhoto', 'Photo associée à la fiche de l’établissement')
              : gallery[activeImage]?.imageSource && gallery[activeImage].imageSource !== 'existing'
                ? gallery[activeImage]?.attribution ||
                  t('hotels.externalPhoto', 'Photo externe — vérifier la source avant utilisation')
                : t('hotels.illustrationPhoto', 'Photo d’illustration — non certifiée comme photo officielle')}
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-4" onClick={(e) => e.stopPropagation()}>
            {gallery.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImage(idx)}
                className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${idx === activeImage ? 'border-brand-amber' : 'border-transparent opacity-60'}`}
              >
                <SmartImage src={item.url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

      <Modal open={Boolean(confirmation)} onClose={() => setConfirmation(null)} title={t('hotels.bookingSuccess', 'Réservation enregistrée !')} maxWidth="max-w-lg">
        {confirmation && (
          <div className="space-y-4 text-sm">
            <div className="rounded-2xl bg-emerald-50 p-4 text-center">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Check className="h-6 w-6" />
              </div>
              <p className="text-xs text-emerald-700">{t('hotels.bookingRef', 'Référence de réservation')}</p>
              <p className="mt-1 font-mono text-xl font-extrabold text-brand-navy">
                {confirmation.reservation?.reservationRef}
              </p>
              <div className="mt-2 flex items-center justify-center gap-2">
                <StatusBadge status={confirmation.reservation?.status} />
                {confirmation.payment && <StatusBadge status={confirmation.payment.status} />}
              </div>
            </div>
            <div className="space-y-2 rounded-xl border border-slate-200 p-4 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">{t('hotels.hotel', 'Hôtel')}</span>
                <span className="text-end font-bold text-brand-navy">{name}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">{t('hotels.roomType', 'Chambre')}</span>
                <span className="text-end font-semibold text-slate-700">
                  {getLocalized(confirmation.reservation?.roomId?.name || selectedRoom?.name, language)}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">{t('hotels.stayDates', 'Dates du séjour')}</span>
                <span className="font-semibold text-slate-700">
                  {formatDate(confirmation.reservation?.checkIn, language)} → {formatDate(confirmation.reservation?.checkOut, language)}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">{t('hotels.guestsRooms', 'Voyageurs / chambres')}</span>
                <span className="font-semibold text-slate-700">
                  {confirmation.reservation?.guests} / {confirmation.reservation?.rooms}
                </span>
              </div>
              <div className="flex justify-between gap-3 border-t border-slate-100 pt-2 text-sm font-extrabold text-brand-navy">
                <span>{t('hotels.totalPrice', 'Total')}</span>
                <span>{formatCurrency(confirmation.reservation?.totalPrice, confirmation.reservation?.currency || 'TND', language)}</span>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              {t('hotels.confirmationHint', 'Retrouvez cette réservation et son paiement dans votre espace client. Le paiement simulé peut être confirmé depuis Mes réservations.')}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/client/reservations" className="btn-primary flex-1" onClick={() => setConfirmation(null)}>
                {t('hotels.myReservations', 'Mes réservations')}
              </Link>
              <button type="button" onClick={() => setConfirmation(null)} className="btn-secondary">
                {t('common.close', 'Fermer')}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

function checkInOrDefault(value) {
  return value || addDaysISO(new Date(), 7);
}

export default HotelDetailPage;
