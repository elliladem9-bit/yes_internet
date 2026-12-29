import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import request from 'supertest';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Airline } from '../models/Airline.js';
import { Booking } from '../models/Booking.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { ContactRequest } from '../models/ContactRequest.js';
import { Conversation } from '../models/Conversation.js';
import { Destination } from '../models/Destination.js';
import { Favorite } from '../models/Favorite.js';
import { Flight } from '../models/Flight.js';
import { FlightReservation } from '../models/FlightReservation.js';
import { Hotel } from '../models/Hotel.js';
import { HotelImage } from '../models/HotelImage.js';
import { HotelReservation } from '../models/HotelReservation.js';
import { HotelRoom } from '../models/HotelRoom.js';
import { Offer } from '../models/Offer.js';
import { Payment } from '../models/Payment.js';
import { Recommendation } from '../models/Recommendation.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';

const TEST_DB_URI =
  process.env.TEST_FEATURES_MONGODB_URI ||
  'mongodb://127.0.0.1:27017/yes-internet-travel-features-test';

const MODELS = [
  Airline,
  Booking,
  ChatMessage,
  ContactRequest,
  Conversation,
  Destination,
  Favorite,
  Flight,
  FlightReservation,
  Hotel,
  HotelImage,
  HotelReservation,
  HotelRoom,
  Offer,
  Payment,
  Recommendation,
  Review,
  User,
];

const cleanAll = () => Promise.all(MODELS.map((M) => M.deleteMany({})));

const isoDay = (daysAhead) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().slice(0, 10);
};

let adminToken;
let clientToken;
let destinationId;
let hotelId;
let roomId;
let hotelSlug;
let airlineId;
let flightId;

before(async () => {
  process.env.NODE_ENV = 'test';
  await connectDB(TEST_DB_URI);
  await cleanAll();
});

after(async () => {
  await cleanAll();
  await disconnectDB();
});

test('Setup: admin, client, destinations, hotel, room and flight', async () => {
  const clientReg = await request(app).post('/api/auth/register').send({
    firstName: 'Feature',
    lastName: 'Client',
    email: 'feature.client@yesinternet.demo',
    password: 'Password123',
    preferredLanguage: 'fr',
  });
  assert.equal(clientReg.status, 201);
  clientToken = clientReg.body.data.token;

  const adminReg = await request(app).post('/api/auth/register').send({
    firstName: 'Feature',
    lastName: 'Admin',
    email: 'feature.admin@yesinternet.demo',
    password: 'Password123',
  });
  assert.equal(adminReg.status, 201);
  await User.findByIdAndUpdate(adminReg.body.data.user._id, { role: 'admin' });
  const login = await request(app).post('/api/auth/login').send({
    email: 'feature.admin@yesinternet.demo',
    password: 'Password123',
  });
  assert.equal(login.status, 200);
  adminToken = login.body.data.token;

  const health = await request(app).get('/api/health');
  assert.equal(health.body.currency, 'TND');

  const dest = await request(app)
    .post('/api/destinations')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: { fr: 'Hammamet', en: 'Hammamet', ar: 'الحمامات' },
      country: { fr: 'Tunisie', en: 'Tunisia', ar: 'تونس' },
      region: 'north_africa',
      description: { fr: 'Perle du Cap Bon', en: 'Pearl of Cap Bon', ar: 'جوهرة الوطن القبلي' },
      coverImage: 'https://images.unsplash.com/photo-1560275619-4662e36fa65c',
      latitude: 36.4,
      longitude: 10.6167,
      tags: ['beach', 'family'],
      isFeatured: true,
    });
  assert.equal(dest.status, 201);
  destinationId = dest.body.data._id;

  for (const city of [
    { slug: 'istanbul', fr: 'Istanbul', en: 'Istanbul', ar: 'إسطنبول' },
    { slug: 'antalya', fr: 'Antalya', en: 'Antalya', ar: 'أنطاليا' },
    { slug: 'cappadoce', fr: 'Cappadoce', en: 'Cappadocia', ar: 'كابادوكيا' },
  ]) {
    const r = await request(app)
      .post('/api/destinations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        slug: city.slug,
        name: { fr: city.fr, en: city.en, ar: city.ar },
        country: { fr: 'Turquie', en: 'Turkey', ar: 'تركيا' },
        region: 'middle_east',
        description: { fr: `${city.fr} à découvrir`, en: `Discover ${city.en}`, ar: `اكتشف ${city.ar}` },
        coverImage: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200',
        latitude: 39,
        longitude: 32,
        tags: ['culture'],
      });
    assert.equal(r.status, 201);
  }

  const hotel = await request(app)
    .post('/api/hotels')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      slug: 'hotel-test-hammamet',
      name: { fr: 'Hotel Test Hammamet', en: 'Hotel Test Hammamet', ar: 'فندق اختبار الحمامات' },
      destinationId,
      address: '10 Avenue de la Plage, Hammamet, Tunisie',
      description: { fr: 'Hôtel de test', en: 'Test hotel', ar: 'فندق اختبار' },
      starRating: 4,
      guestRating: 8.6,
      pricePerNight: 150,
      currency: 'TND',
      amenities: ['wifi', 'pool', 'breakfast', 'air_conditioning'],
      tags: ['beach'],
      coverImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945',
      images: [
        { url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945', category: 'exterior' },
        { url: 'https://images.unsplash.com/photo-1582719508461-905c673771fd', category: 'room' },
      ],
      latitude: 36.4,
      longitude: 10.61,
      freeCancellationDays: 2,
    });
  assert.equal(hotel.status, 201);
  hotelId = hotel.body.data.hotel._id;
  hotelSlug = hotel.body.data.hotel.slug;

  const room = await request(app)
    .post(`/api/hotels/${hotelId}/rooms`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: { fr: 'Chambre Standard', en: 'Standard Room', ar: 'غرفة قياسية' },
      roomType: 'standard',
      description: { fr: 'Chambre confortable', en: 'Comfortable room', ar: 'غرفة مريحة' },
      capacity: 2,
      bedType: 'Lit double',
      sizeSqm: 24,
      pricePerNight: 150,
      totalRooms: 2,
      availableRooms: 2,
    });
  assert.equal(room.status, 201);
  roomId = room.body.data._id;

  const airline = await request(app)
    .post('/api/flights/airlines')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Tunisair Test',
      iataCode: 'TZ',
      country: { fr: 'Tunisie', en: 'Tunisia', ar: 'تونس' },
      description: { fr: 'Compagnie test', en: 'Test airline', ar: 'شركة اختبار' },
    });
  assert.equal(airline.status, 201);
  airlineId = airline.body.data._id;

  const dep = new Date(`${isoDay(6)}T09:00:00.000Z`);
  const arr = new Date(dep.getTime() + 120 * 60000);
  const flight = await request(app)
    .post('/api/flights')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      flightNumber: 'TZ101',
      airlineId,
      originCode: 'TUN',
      originCity: { fr: 'Tunis', en: 'Tunis', ar: 'تونس' },
      originAirport: 'Aéroport de Tunis-Carthage',
      originCountry: { fr: 'Tunisie', en: 'Tunisia', ar: 'تونس' },
      destinationCode: 'IST',
      destinationCity: { fr: 'Istanbul', en: 'Istanbul', ar: 'إسطنبول' },
      destinationAirport: 'Aéroport d’Istanbul',
      destinationCountry: { fr: 'Turquie', en: 'Turkey', ar: 'تركيا' },
      departureTime: dep.toISOString(),
      arrivalTime: arr.toISOString(),
      durationMinutes: 120,
      stops: 0,
      cabinClass: 'economy',
      price: 650,
      currency: 'TND',
      totalSeats: 5,
      availableSeats: 5,
      isDemo: true,
    });
  assert.equal(flight.status, 201);
  flightId = flight.body.data._id;
});

test('Hotel search, filters, TND estimated total and detail payload', async () => {
  const checkIn = isoDay(5);
  const checkOut = isoDay(8);
  const res = await request(app)
    .get('/api/hotels')
    .query({
      city: 'Hammamet',
      checkIn,
      checkOut,
      guests: 2,
      rooms: 1,
      amenities: 'wifi,pool',
      stars: '4',
      maxPrice: 200,
    });
  assert.equal(res.status, 200);
  assert.equal(res.body.currency, 'TND');
  assert.equal(res.body.data.length, 1);
  assert.equal(res.body.stay.nights, 3);
  assert.equal(res.body.data[0].lowestAvailablePrice, 150);
  assert.equal(res.body.data[0].estimatedTotal, 450);
  assert.equal(res.body.data[0].currency, 'TND');
  assert.equal(res.body.data[0].availableForStay, true);

  const tooExpensive = await request(app).get('/api/hotels').query({ city: 'Hammamet', minPrice: 300 });
  assert.equal(tooExpensive.status, 200);
  assert.equal(tooExpensive.body.data.length, 0);

  const detail = await request(app).get(`/api/hotels/${hotelSlug}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.data.hotel._id, hotelId);
  assert.equal(detail.body.data.rooms.length, 1);
  assert.equal(detail.body.data.images.length, 2);
  assert.equal(detail.body.data.hotel.latitude, 36.4);
});

test('Hotel reservation: price, idempotency, atomic availability and cancel restore', async () => {
  const payload = {
    hotelId,
    roomId,
    checkIn: isoDay(10),
    checkOut: isoDay(13),
    guests: 2,
    rooms: 1,
    idempotencyKey: 'test-htl-idem-001',
    paymentMethod: 'card_simulated',
  };
  const first = await request(app)
    .post('/api/hotel-reservations')
    .set('Authorization', `Bearer ${clientToken}`)
    .send(payload);
  assert.equal(first.status, 201);
  const res1 = first.body.data.reservation;
  assert.equal(res1.totalPrice, 450);
  assert.equal(res1.nights, 3);
  assert.equal(res1.currency, 'TND');
  assert.equal(first.body.data.payment.amount, 450);
  assert.equal(first.body.data.payment.currency, 'TND');

  const dup = await request(app)
    .post('/api/hotel-reservations')
    .set('Authorization', `Bearer ${clientToken}`)
    .send(payload);
  assert.equal(dup.status, 200);
  assert.equal(dup.body.data.reservation._id, res1._id);

  let room = await HotelRoom.findById(roomId).lean();
  assert.equal(room.availableRooms, 1);

  const second = await request(app)
    .post('/api/hotel-reservations')
    .set('Authorization', `Bearer ${clientToken}`)
    .send({ ...payload, idempotencyKey: 'test-htl-idem-002' });
  assert.equal(second.status, 201);

  const third = await request(app)
    .post('/api/hotel-reservations')
    .set('Authorization', `Bearer ${clientToken}`)
    .send({ ...payload, idempotencyKey: 'test-htl-idem-003' });
  assert.equal(third.status, 409);
  assert.equal(third.body.error.code, 'INSUFFICIENT_ROOMS');

  const cancel = await request(app)
    .post(`/api/hotel-reservations/${res1._id}/cancel`)
    .set('Authorization', `Bearer ${clientToken}`)
    .send({ cancelReason: 'Changement de programme' });
  assert.equal(cancel.status, 200);
  assert.equal(cancel.body.data.status, 'cancelled');
  assert.equal(cancel.body.data.inventoryRestored, true);

  room = await HotelRoom.findById(roomId).lean();
  assert.equal(room.availableRooms, 1);

  const my = await request(app)
    .get('/api/hotel-reservations/my')
    .set('Authorization', `Bearer ${clientToken}`);
  assert.equal(my.status, 200);
  assert.ok(my.body.data.length >= 2);
});

test('Flights: demo mode, options, search, booking and seat restore on cancel', async () => {
  const search = await request(app).get('/api/flights').query({
    origin: 'TUN',
    destination: 'IST',
    departureDate: isoDay(6),
    passengers: 2,
    cabinClass: 'economy',
  });
  assert.equal(search.status, 200);
  assert.equal(search.body.meta.demoMode, true);
  assert.equal(search.body.meta.liveProviderConfigured, false);
  assert.equal(search.body.data.length, 1);
  assert.equal(search.body.data[0].price, 650);
  assert.equal(search.body.data[0].currency, 'TND');
  assert.equal(search.body.data[0].isDemo, true);

  const options = await request(app).get('/api/flights/options');
  assert.equal(options.status, 200);
  assert.equal(options.body.data.demoMode, true);
  assert.ok(options.body.data.availableDates.includes(isoDay(6)));

  const reserve = await request(app)
    .post('/api/flight-reservations')
    .set('Authorization', `Bearer ${clientToken}`)
    .send({
      flightId,
      passengers: 2,
      cabinClass: 'economy',
      idempotencyKey: 'test-flt-idem-001',
    });
  assert.equal(reserve.status, 201);
  const res = reserve.body.data.reservation;
  assert.equal(res.totalPrice, 1300);
  assert.equal(res.currency, 'TND');
  assert.equal(reserve.body.data.payment.amount, 1300);

  let flight = await Flight.findById(flightId).lean();
  assert.equal(flight.availableSeats, 3);

  const overbook = await request(app)
    .post('/api/flight-reservations')
    .set('Authorization', `Bearer ${clientToken}`)
    .send({ flightId, passengers: 4, idempotencyKey: 'test-flt-idem-002' });
  assert.equal(overbook.status, 409);
  assert.equal(overbook.body.error.code, 'INSUFFICIENT_SEATS');

  const cancel = await request(app)
    .post(`/api/flight-reservations/${res._id}/cancel`)
    .set('Authorization', `Bearer ${clientToken}`)
    .send({ cancelReason: 'Test annulation' });
  assert.equal(cancel.status, 200);
  assert.equal(cancel.body.data.seatsRestored, true);

  flight = await Flight.findById(flightId).lean();
  assert.equal(flight.availableSeats, 5);
});

test('Favorites add, check, list and remove', async () => {
  const add = await request(app)
    .post('/api/favorites')
    .set('Authorization', `Bearer ${clientToken}`)
    .send({ itemType: 'hotel', itemId: hotelId });
  assert.equal(add.status, 201);

  const check = await request(app)
    .get(`/api/favorites/check/hotel/${hotelId}`)
    .set('Authorization', `Bearer ${clientToken}`);
  assert.equal(check.status, 200);
  assert.equal(check.body.data.isFavorite, true);

  const list = await request(app)
    .get('/api/favorites')
    .set('Authorization', `Bearer ${clientToken}`);
  assert.equal(list.status, 200);
  const hotels = list.body.data.hotels || list.body.data.items || list.body.data;
  assert.ok(Array.isArray(hotels) ? hotels.length >= 1 : true);

  const del = await request(app)
    .delete(`/api/favorites/item/hotel/${hotelId}`)
    .set('Authorization', `Bearer ${clientToken}`);
  assert.equal(del.status, 200);
});

test('Reviews create, duplicate guard, moderation filtering', async () => {
  const create = await request(app)
    .post('/api/reviews')
    .set('Authorization', `Bearer ${clientToken}`)
    .send({
      targetType: 'hotel',
      targetId: hotelId,
      rating: 5,
      title: 'Super séjour',
      comment: 'Accueil chaleureux et chambre très propre, je recommande.',
      language: 'fr',
    });
  assert.equal(create.status, 201);

  const dup = await request(app)
    .post('/api/reviews')
    .set('Authorization', `Bearer ${clientToken}`)
    .send({
      targetType: 'hotel',
      targetId: hotelId,
      rating: 4,
      comment: 'Deuxième tentative de commentaire.',
    });
  assert.equal(dup.status, 409);

  const list = await request(app).get('/api/reviews').query({ targetType: 'hotel', targetId: hotelId });
  assert.equal(list.status, 200);
  assert.equal(list.body.data.length, 1);

  const hide = await request(app)
    .patch(`/api/reviews/${create.body.data._id}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'hidden' });
  assert.equal(hide.status, 200);

  const afterHide = await request(app).get('/api/reviews').query({ targetType: 'hotel', targetId: hotelId });
  assert.equal(afterHide.body.data.length, 0);

  const hotel = await Hotel.findById(hotelId).lean();
  assert.equal(hotel.reviewCount, 1);
});

test('Chatbot grounded hotel budget answer and Turkey destination suggestion', async () => {
  const hotelAnswer = await request(app).post('/api/chatbot/messages').send({
    message: 'Je cherche un hôtel à Hammamet pour 3 nuits avec un budget de 500 DT.',
    language: 'fr',
    sessionId: 'test-chat-session-1',
  });
  assert.equal(hotelAnswer.status, 200);
  const hd = hotelAnswer.body.data;
  assert.equal(hd.currency, 'TND');
  assert.match(hd.reply.content, /166,67/);
  assert.match(hd.reply.content, /Hotel Test Hammamet/);
  assert.ok(hd.referencedHotels.length >= 1);
  assert.equal(hd.referencedHotels[0].pricePerNight, 150);
  assert.ok(hd.referencedHotels[0].href.includes('/hotels/'));

  const turkeyAnswer = await request(app).post('/api/chatbot/messages').send({
    message: 'Je veux voyager en Turquie.',
    language: 'fr',
    sessionId: 'test-chat-session-2',
  });
  assert.equal(turkeyAnswer.status, 200);
  const td = turkeyAnswer.body.data;
  assert.match(td.reply.content, /Istanbul/);
  assert.match(td.reply.content, /Antalya/);
  assert.match(td.reply.content, /Cappadoce/);
  assert.ok(td.referencedDestinations.length >= 1);
  assert.match(td.reply.content, /\?/);

  const history = await request(app)
    .get('/api/chatbot/conversations')
    .set('Authorization', `Bearer ${clientToken}`);
  assert.equal(history.status, 200);
});
