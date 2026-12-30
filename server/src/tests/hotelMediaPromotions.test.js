import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test, { after, before } from 'node:test';
import request from 'supertest';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Destination } from '../models/Destination.js';
import { Hotel } from '../models/Hotel.js';
import { HotelImage } from '../models/HotelImage.js';
import { PromotionalBar } from '../models/PromotionalBar.js';
import { User } from '../models/User.js';
import { evaluateHotelMatch } from '../services/hotelImage.service.js';

const TEST_DB_URI =
  process.env.TEST_HOTEL_MEDIA_MONGODB_URI ||
  'mongodb://127.0.0.1:27017/yes-internet-travel-hotel-media-test';

const MODELS = [Destination, Hotel, HotelImage, PromotionalBar, User];
const cleanAll = () => Promise.all(MODELS.map((Model) => Model.deleteMany({})));
const uploadedPaths = [];
const originalProviders = {
  google: env.GOOGLE_PLACES_API_KEY,
  unsplash: env.UNSPLASH_ACCESS_KEY,
  pexels: env.PEXELS_API_KEY,
};

const PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z7u8AAAAASUVORK5CYII=';

let adminToken;
let clientToken;
let destinationId;
let hotelId;
let firstImage;
let secondImage;

const hoursFromNow = (hours) => new Date(Date.now() + hours * 3600000).toISOString();

before(async () => {
  process.env.NODE_ENV = 'test';
  env.GOOGLE_PLACES_API_KEY = '';
  env.UNSPLASH_ACCESS_KEY = '';
  env.PEXELS_API_KEY = '';
  await connectDB(TEST_DB_URI);
  await cleanAll();

  const clientReg = await request(app).post('/api/auth/register').send({
    firstName: 'Media',
    lastName: 'Client',
    email: 'media.client@yesinternet.demo',
    password: 'Password123',
  });
  assert.equal(clientReg.status, 201);
  clientToken = clientReg.body.data.token;

  const adminReg = await request(app).post('/api/auth/register').send({
    firstName: 'Media',
    lastName: 'Admin',
    email: 'media.admin@yesinternet.demo',
    password: 'Password123',
  });
  assert.equal(adminReg.status, 201);
  await User.findByIdAndUpdate(adminReg.body.data.user._id, { role: 'admin' });
  const login = await request(app).post('/api/auth/login').send({
    email: 'media.admin@yesinternet.demo',
    password: 'Password123',
  });
  assert.equal(login.status, 200);
  adminToken = login.body.data.token;

  const destination = await request(app)
    .post('/api/destinations')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: { fr: 'Hammamet', en: 'Hammamet', ar: 'الحمامات' },
      country: { fr: 'Tunisie', en: 'Tunisia', ar: 'تونس' },
      region: 'north_africa',
      description: {
        fr: 'Destination de test pour les photos hôtel.',
        en: 'Test destination for hotel photos.',
        ar: 'وجهة اختبار لصور الفنادق.',
      },
      coverImage: 'https://example.com/hammamet.jpg',
      latitude: 36.4,
      longitude: 10.6167,
      tags: ['beach'],
    });
  assert.equal(destination.status, 201);
  destinationId = destination.body.data._id;

  const hotel = await request(app)
    .post('/api/hotels')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      slug: 'la-badira-test',
      name: { fr: 'La Badira', en: 'La Badira', ar: 'لا باديرا' },
      destinationId,
      address: 'Zone touristique, Hammamet, Tunisie',
      description: {
        fr: 'Hôtel de test pour la gestion des photos.',
        en: 'Test hotel for photo management.',
        ar: 'فندق اختبار لإدارة الصور.',
      },
      starRating: 5,
      guestRating: 9.1,
      pricePerNight: 320,
      currency: 'TND',
      amenities: ['wifi', 'pool', 'spa'],
      tags: ['beach', 'luxury'],
      coverImage: 'https://example.com/la-badira-cover.jpg',
      latitude: 36.4,
      longitude: 10.61,
    });
  assert.equal(hotel.status, 201);
  hotelId = hotel.body.data.hotel._id;
});

after(async () => {
  for (const uploadedPath of uploadedPaths) {
    await fs.rm(path.join(process.cwd(), uploadedPath.replace(/^\//, '')), { force: true });
  }
  await cleanAll();
  await disconnectDB();
  env.GOOGLE_PLACES_API_KEY = originalProviders.google;
  env.UNSPLASH_ACCESS_KEY = originalProviders.unsplash;
  env.PEXELS_API_KEY = originalProviders.pexels;
});

test('Hotel photo matching rejects a different hotel or a different city', () => {
  const exact = evaluateHotelMatch({
    candidateName: 'La Badira',
    address: 'Zone touristique, Hammamet, Tunisie',
    hotelName: 'La Badira',
    city: 'Hammamet',
    country: 'Tunisie',
  });
  assert.equal(exact.matched, true);
  assert.ok(exact.score >= 82);
  assert.equal(exact.reason, 'CORRESPONDANCE_VERIFIEE');

  const differentHotel = evaluateHotelMatch({
    candidateName: 'La Badira Palace',
    address: 'Zone touristique, Hammamet, Tunisie',
    hotelName: 'La Badira',
    city: 'Hammamet',
    country: 'Tunisie',
  });
  assert.equal(differentHotel.matched, false);
  assert.equal(differentHotel.reason, 'NOM_DIFFERENT');

  const differentCity = evaluateHotelMatch({
    candidateName: 'La Badira',
    address: 'Zone touristique, Sousse, Tunisie',
    hotelName: 'La Badira',
    city: 'Hammamet',
    country: 'Tunisie',
  });
  assert.equal(differentCity.matched, false);
  assert.equal(differentCity.reason, 'VILLE_NON_VERIFIEE');
});

test('Photo search without provider reports configuration and never inserts a generic image', async () => {
  const before = await HotelImage.countDocuments({ hotelId });

  const search = await request(app)
    .post(`/api/hotels/${hotelId}/search-images`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ limit: 8 });
  assert.equal(search.status, 200);
  assert.equal(search.body.success, true);
  assert.equal(search.body.meta.configured, false);
  assert.equal(search.body.meta.searched, false);
  assert.equal(search.body.data.length, 0);
  assert.ok(search.body.meta.warnings.length >= 1);

  const after = await HotelImage.countDocuments({ hotelId });
  assert.equal(after, before);

  const forbidden = await request(app)
    .post(`/api/hotels/${hotelId}/search-images`)
    .set('Authorization', `Bearer ${clientToken}`)
    .send({});
  assert.equal(forbidden.status, 403);
});

test('Hotel photo upload, primary selection, metadata update and delete', async () => {
  const unauthorized = await request(app)
    .post(`/api/hotels/${hotelId}/images`)
    .send({ dataUrl: PNG_DATA_URL });
  assert.equal(unauthorized.status, 401);

  const forbidden = await request(app)
    .post(`/api/hotels/${hotelId}/images`)
    .set('Authorization', `Bearer ${clientToken}`)
    .send({ dataUrl: PNG_DATA_URL });
  assert.equal(forbidden.status, 403);

  const uploaded = await request(app)
    .post(`/api/hotels/${hotelId}/images`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      dataUrl: PNG_DATA_URL,
      imageType: 'exterior',
      caption: 'Façade fournie par l’hôtel',
      alt: 'La Badira Hammamet façade',
    });
  assert.equal(uploaded.status, 201);
  firstImage = uploaded.body.data;
  assert.match(firstImage.imageUrl, /^\/uploads\/hotels\/upload-la-badira-test-.+\.png$/);
  assert.equal(firstImage.imageSource, 'upload');
  assert.equal(firstImage.imageType, 'exterior');
  assert.equal(firstImage.isPrimary, true);
  assert.equal(firstImage.isOfficial, false);
  uploadedPaths.push(firstImage.imageUrl);

  const staticFile = await request(app).get(firstImage.imageUrl);
  assert.equal(staticFile.status, 200);
  assert.match(staticFile.headers['content-type'], /image\/png/);

  let hotel = await Hotel.findById(hotelId).lean();
  assert.equal(hotel.coverImage, firstImage.imageUrl);

  const second = await request(app)
    .post(`/api/hotels/${hotelId}/images`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      imageUrl: 'https://example.com/la-badira-pool.jpg',
      imageType: 'pool',
      displayOrder: 4,
      alt: 'Piscine La Badira',
    });
  assert.equal(second.status, 201);
  secondImage = second.body.data;
  assert.equal(secondImage.isPrimary, false);
  assert.equal(secondImage.displayOrder, 4);
  assert.equal(secondImage.order, 4);

  const setPrimary = await request(app)
    .put(`/api/hotels/${hotelId}/images/${secondImage._id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ isPrimary: true, imageType: 'restaurant', caption: 'Restaurant principal' });
  assert.equal(setPrimary.status, 200);
  assert.equal(setPrimary.body.data.isPrimary, true);
  assert.equal(setPrimary.body.data.imageType, 'restaurant');
  assert.equal(setPrimary.body.data.caption, 'Restaurant principal');

  let firstInDb = await HotelImage.findById(firstImage._id).lean();
  assert.equal(firstInDb.isPrimary, false);
  hotel = await Hotel.findById(hotelId).lean();
  assert.equal(hotel.coverImage, 'https://example.com/la-badira-pool.jpg');

  const unsetPrimary = await request(app)
    .put(`/api/hotels/${hotelId}/images/${secondImage._id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ isPrimary: false });
  assert.equal(unsetPrimary.status, 200);
  assert.equal(unsetPrimary.body.data.isPrimary, false);
  firstInDb = await HotelImage.findById(firstImage._id).lean();
  assert.equal(firstInDb.isPrimary, true);
  hotel = await Hotel.findById(hotelId).lean();
  assert.equal(hotel.coverImage, firstImage.imageUrl);

  const restorePrimary = await request(app)
    .put(`/api/hotels/${hotelId}/images/${secondImage._id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ isPrimary: true });
  assert.equal(restorePrimary.status, 200);

  const detail = await request(app).get(`/api/hotels/${hotelId}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.data.images[0]._id, secondImage._id);

  const removed = await request(app)
    .delete(`/api/hotels/${hotelId}/images/${secondImage._id}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(removed.status, 200);

  firstInDb = await HotelImage.findById(firstImage._id).lean();
  assert.equal(firstInDb.isPrimary, true);
  hotel = await Hotel.findById(hotelId).lean();
  assert.equal(hotel.coverImage, firstImage.imageUrl);

  const list = await request(app).get(`/api/hotels/${hotelId}/images`);
  assert.equal(list.status, 200);
  assert.equal(list.body.data.length, 1);
  assert.equal(list.body.data[0]._id, firstImage._id);
});

test('Promotion admin routes are protected', async () => {
  const anonymous = await request(app).get('/api/admin/promotions');
  assert.equal(anonymous.status, 401);

  const forbidden = await request(app)
    .get('/api/admin/promotions')
    .set('Authorization', `Bearer ${clientToken}`);
  assert.equal(forbidden.status, 403);
});

test('Promotion CRUD, scheduling, page targeting, ordering and featured uniqueness', async () => {
  assert.equal(await PromotionalBar.countDocuments(), 0);

  const create = (payload) =>
    request(app)
      .post('/api/admin/promotions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);

  const home = await create({
    message: 'Offre accueil',
    pages: ['home'],
    displayOrder: 5,
    startDate: hoursFromNow(-1),
    endDate: hoursFromNow(2),
    backgroundColor: '#0B2545',
    textColor: '#E0F2FE',
  });
  assert.equal(home.status, 201);
  assert.equal(home.body.data.isActive, true);

  const allPages = await create({
    message: 'Offre toutes pages',
    pages: ['all'],
    isFeatured: true,
    displayOrder: 1,
    displayDuration: 6,
  });
  assert.equal(allPages.status, 201);

  const featured = await create({
    message: 'Offre mise en avant',
    pages: ['all', 'hotels'],
    isFeatured: true,
    displayOrder: 2,
  });
  assert.equal(featured.status, 201);
  assert.deepEqual(featured.body.data.pages, ['all']);

  const allPagesInDb = await PromotionalBar.findById(allPages.body.data._id).lean();
  assert.equal(allPagesInDb.isFeatured, false);

  const scheduled = await create({
    message: 'Offre future',
    pages: ['all'],
    startDate: hoursFromNow(3),
  });
  assert.equal(scheduled.status, 201);

  const expired = await create({
    message: 'Offre expirée',
    pages: ['all'],
    endDate: hoursFromNow(-1),
  });
  assert.equal(expired.status, 201);

  const inactive = await create({
    message: 'Offre désactivée',
    pages: ['all'],
    isActive: false,
  });
  assert.equal(inactive.status, 201);

  const contact = await create({
    message: 'Offre contact',
    pages: ['contact'],
    displayOrder: 4,
  });
  assert.equal(contact.status, 201);

  const invalidDates = await create({
    message: 'Dates invalides',
    startDate: hoursFromNow(2),
    endDate: hoursFromNow(1),
  });
  assert.equal(invalidDates.status, 400);
  assert.equal(invalidDates.body.error.code, 'INVALID_PROMOTION_DATES');

  const activeHome = await request(app).get('/api/promotions/active').query({ page: 'home' });
  assert.equal(activeHome.status, 200);
  const homeIds = activeHome.body.data.map((promotion) => promotion._id);
  assert.equal(homeIds.length, 3);
  assert.equal(homeIds[0], featured.body.data._id);
  assert.ok(homeIds.includes(home.body.data._id));
  assert.ok(homeIds.includes(allPages.body.data._id));
  assert.ok(!homeIds.includes(scheduled.body.data._id));
  assert.ok(!homeIds.includes(expired.body.data._id));
  assert.ok(!homeIds.includes(inactive.body.data._id));
  assert.ok(!homeIds.includes(contact.body.data._id));

  const activeHotels = await request(app).get('/api/promotions/active').query({ page: 'hotels' });
  assert.equal(activeHotels.body.data.length, 2);

  const activeContact = await request(app).get('/api/promotions/active').query({ page: 'contact' });
  const contactIds = activeContact.body.data.map((promotion) => promotion._id);
  assert.equal(contactIds.length, 3);
  assert.ok(contactIds.includes(contact.body.data._id));
  assert.ok(!contactIds.includes(home.body.data._id));

  const originalStart = home.body.data.startDate;
  const originalEnd = home.body.data.endDate;
  const updated = await request(app)
    .put(`/api/admin/promotions/${home.body.data._id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ message: 'Offre accueil modifiée', linkUrl: '/offers' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.message, 'Offre accueil modifiée');
  assert.equal(updated.body.data.linkUrl, '/offers');
  assert.equal(updated.body.data.startDate, originalStart);
  assert.equal(updated.body.data.endDate, originalEnd);

  const invalidUpdate = await request(app)
    .put(`/api/admin/promotions/${home.body.data._id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ startDate: hoursFromNow(6) });
  assert.equal(invalidUpdate.status, 400);
  assert.equal(invalidUpdate.body.error.code, 'INVALID_PROMOTION_DATES');

  const toggleOff = await request(app)
    .patch(`/api/admin/promotions/${home.body.data._id}/toggle`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(toggleOff.status, 200);
  assert.equal(toggleOff.body.data.isActive, false);

  const afterOff = await request(app).get('/api/promotions/active').query({ page: 'home' });
  assert.ok(!afterOff.body.data.some((promotion) => promotion._id === home.body.data._id));

  const toggleOn = await request(app)
    .patch(`/api/admin/promotions/${home.body.data._id}/toggle`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(toggleOn.status, 200);
  assert.equal(toggleOn.body.data.isActive, true);

  const afterOn = await request(app).get('/api/promotions/active').query({ page: 'home' });
  assert.ok(afterOn.body.data.some((promotion) => promotion._id === home.body.data._id));

  const removeContact = await request(app)
    .delete(`/api/admin/promotions/${contact.body.data._id}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(removeContact.status, 200);

  const afterDelete = await request(app).get('/api/promotions/active').query({ page: 'contact' });
  assert.ok(!afterDelete.body.data.some((promotion) => promotion._id === contact.body.data._id));

  const adminList = await request(app)
    .get('/api/admin/promotions')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(adminList.status, 200);
  assert.equal(adminList.body.data.length, 6);
});
