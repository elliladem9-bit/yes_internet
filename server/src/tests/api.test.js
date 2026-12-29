import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import request from 'supertest';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Booking } from '../models/Booking.js';
import { ContactRequest } from '../models/ContactRequest.js';
import { Conversation } from '../models/Conversation.js';
import { Destination } from '../models/Destination.js';
import { Offer } from '../models/Offer.js';
import { Payment } from '../models/Payment.js';
import { Recommendation } from '../models/Recommendation.js';
import { User } from '../models/User.js';

const TEST_DB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/yes-internet-travel-test';

let adminToken;
let agentToken;
let clientToken;
let client2Token;
let createdDestId;
let createdOfferId;
let createdBookingId;

before(async () => {
  process.env.NODE_ENV = 'test';
  await connectDB(TEST_DB_URI);
  await Promise.all([
    User.deleteMany({}),
    Destination.deleteMany({}),
    Offer.deleteMany({}),
    Booking.deleteMany({}),
    Payment.deleteMany({}),
    Conversation.deleteMany({}),
    Recommendation.deleteMany({}),
    ContactRequest.deleteMany({}),
  ]);
});

after(async () => {
  await Promise.all([
    User.deleteMany({}),
    Destination.deleteMany({}),
    Offer.deleteMany({}),
    Booking.deleteMany({}),
    Payment.deleteMany({}),
    Conversation.deleteMany({}),
    Recommendation.deleteMany({}),
    ContactRequest.deleteMany({}),
  ]);
  await disconnectDB();
});

test('GET /api/health reports connected MongoDB', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.database, 'connected');
});

test('Public registration ignores client-supplied role and enforces client role', async () => {
  const res = await request(app).post('/api/auth/register').send({
    firstName: 'Test',
    lastName: 'Client',
    email: 'testclient@yesinternet.demo',
    password: 'Password123',
    role: 'admin', // attempted privilege escalation
    preferredLanguage: 'fr',
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.data.user.role, 'client');
  assert.equal(res.body.data.user.passwordHash, undefined);
  clientToken = res.body.data.token;

  const res2 = await request(app).post('/api/auth/register').send({
    firstName: 'Other',
    lastName: 'Client',
    email: 'otherclient@yesinternet.demo',
    password: 'Password123',
  });
  assert.equal(res2.status, 201);
  client2Token = res2.body.data.token;
});

test('Promote admin & create agent, verify RBAC 401/403 guards', async () => {
  const adminReg = await request(app).post('/api/auth/register').send({
    firstName: 'Super',
    lastName: 'Admin',
    email: 'superadmin@yesinternet.demo',
    password: 'Password123',
  });
  assert.equal(adminReg.status, 201);
  await User.findByIdAndUpdate(adminReg.body.data.user._id, { role: 'admin' });

  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'superadmin@yesinternet.demo',
    password: 'Password123',
  });
  assert.equal(adminLogin.status, 200);
  adminToken = adminLogin.body.data.token;

  // Unauthenticated access returns 401
  const unauth = await request(app).get('/api/admin/analytics');
  assert.equal(unauth.status, 401);

  // Client accessing admin analytics returns 403
  const forbidden = await request(app)
    .get('/api/admin/analytics')
    .set('Authorization', `Bearer ${clientToken}`);
  assert.equal(forbidden.status, 403);

  // Admin creates agent
  const agentCreate = await request(app)
    .post('/api/users')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      firstName: 'Agency',
      lastName: 'Agent',
      email: 'agencyagent@yesinternet.demo',
      password: 'Password123',
      role: 'agent',
    });
  assert.equal(agentCreate.status, 201);

  const agentLogin = await request(app).post('/api/auth/login').send({
    email: 'agencyagent@yesinternet.demo',
    password: 'Password123',
  });
  agentToken = agentLogin.body.data.token;
});

test('Agent can create destination & offer; client cannot', async () => {
  const destPayload = {
    name: { fr: 'Marrakech', en: 'Marrakech', ar: 'مراكش' },
    country: { fr: 'Maroc', en: 'Morocco', ar: 'المغرب' },
    region: 'north_africa',
    description: { fr: 'Description FR', en: 'Description EN', ar: 'وصف عربي' },
    coverImage: 'https://images.unsplash.com/photo-1597212618440-806262de4f6b',
    tags: ['culture', 'desert'],
    isFeatured: true,
  };

  const clientDenied = await request(app)
    .post('/api/destinations')
    .set('Authorization', `Bearer ${clientToken}`)
    .send(destPayload);
  assert.equal(clientDenied.status, 403);

  const destRes = await request(app)
    .post('/api/destinations')
    .set('Authorization', `Bearer ${agentToken}`)
    .send(destPayload);
  assert.equal(destRes.status, 201);
  createdDestId = destRes.body.data._id;

  const departureDate = new Date(Date.now() + 20 * 86400000).toISOString();
  const returnDate = new Date(Date.now() + 24 * 86400000).toISOString();

  const offerRes = await request(app)
    .post('/api/offers')
    .set('Authorization', `Bearer ${agentToken}`)
    .send({
      title: { fr: 'Marrakech Test', en: 'Marrakech Test', ar: 'اختبار مراكش' },
      summary: { fr: 'Résumé', en: 'Summary', ar: 'ملخص' },
      description: { fr: 'Desc FR', en: 'Desc EN', ar: 'وصف' },
      destinationId: createdDestId,
      pricePerPerson: 450,
      durationDays: 4,
      departureDate,
      returnDate,
      totalSeats: 3,
      availableSeats: 3,
      category: 'cultural',
      tags: ['culture', 'desert'],
      images: ['https://images.unsplash.com/photo-1597212618440-806262de4f6b'],
    });
  assert.equal(offerRes.status, 201);
  createdOfferId = offerRes.body.data._id;
});

test('Atomic booking prevents overbooking under concurrent requests and restores seats once on cancel', async () => {
  // Two concurrent requests each asking for 2 seats on a 3-seat offer: exactly ONE must succeed
  const [r1, r2] = await Promise.all([
    request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ offerId: createdOfferId, travelers: 2, paymentMethod: 'card_simulated' }),
    request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${client2Token}`)
      .send({ offerId: createdOfferId, travelers: 2, paymentMethod: 'card_simulated' }),
  ]);

  const statuses = [r1.status, r2.status].sort();
  assert.deepEqual(statuses, [201, 409]);

  const winner = r1.status === 201 ? r1 : r2;
  const winnerToken = r1.status === 201 ? clientToken : client2Token;
  const loserToken = r1.status === 201 ? client2Token : clientToken;
  createdBookingId = winner.body.data.booking._id;

  // Verify server computed total price = 450 * 2 = 900
  assert.equal(winner.body.data.booking.totalPrice, 900);
  assert.equal(winner.body.data.remainingSeats, 1);

  // Other client cannot view or cancel winner's booking
  const crossView = await request(app)
    .get(`/api/bookings/${createdBookingId}`)
    .set('Authorization', `Bearer ${loserToken}`);
  assert.equal(crossView.status, 403);

  // Simulate payment
  const payRes = await request(app)
    .post('/api/payments/simulate')
    .set('Authorization', `Bearer ${winnerToken}`)
    .send({ bookingId: createdBookingId, method: 'card_simulated' });
  assert.equal(payRes.status, 200);
  assert.equal(payRes.body.data.payment.status, 'paid');
  assert.equal(payRes.body.data.booking.status, 'confirmed');

  // Cancel booking -> seats restored from 1 back to 3, payment marked refunded
  const cancelRes = await request(app)
    .post(`/api/bookings/${createdBookingId}/cancel`)
    .set('Authorization', `Bearer ${winnerToken}`)
    .send({ cancelReason: 'Change of plans' });
  assert.equal(cancelRes.status, 200);
  assert.equal(cancelRes.body.data.status, 'cancelled');

  const offerAfterCancel = await Offer.findById(createdOfferId);
  assert.equal(offerAfterCancel.availableSeats, 3);

  // Second cancel attempt rejected and does NOT double-restore seats
  const secondCancel = await request(app)
    .post(`/api/bookings/${createdBookingId}/cancel`)
    .set('Authorization', `Bearer ${winnerToken}`)
    .send({});
  assert.equal(secondCancel.status, 400);
  const offerAfterSecond = await Offer.findById(createdOfferId);
  assert.equal(offerAfterSecond.availableSeats, 3);
});

test('Chatbot returns grounded MongoDB offers and persists conversation without LLM API key', async () => {
  const res = await request(app)
    .post('/api/chatbot/messages')
    .set('Authorization', `Bearer ${clientToken}`)
    .send({
      message: 'Avez-vous un voyage culturel à Marrakech pour moins de 500 EUR ?',
      language: 'fr',
    });

  assert.equal(res.status, 200);
  assert.ok(res.body.data.conversationId);
  assert.equal(res.body.data.reply.meta.grounded, true);
  assert.equal(res.body.data.reply.meta.fallbackUsed, true);
  assert.ok(res.body.data.referencedOffers.length >= 1);
  assert.equal(res.body.data.referencedOffers[0].pricePerPerson, 450);

  const saved = await Conversation.findById(res.body.data.conversationId);
  assert.equal(saved.messages.length, 2);
});

test('Recommendation engine scores real MongoDB offers and saves record', async () => {
  const res = await request(app)
    .post('/api/recommendations')
    .set('Authorization', `Bearer ${clientToken}`)
    .send({
      budget: 1000,
      travelers: 2,
      durationDays: 4,
      preferences: ['culture', 'desert'],
      language: 'en',
    });

  assert.equal(res.status, 201);
  assert.equal(res.body.data.usedRelaxedBudget, false);
  assert.equal(res.body.data.enrichedResults.length, 1);
  assert.equal(String(res.body.data.enrichedResults[0].offer._id), String(createdOfferId));

  const savedCount = await Recommendation.countDocuments();
  assert.equal(savedCount, 1);
});

test('Contact request submission & agent management works', async () => {
  const submit = await request(app).post('/api/contact').send({
    fullName: 'Visitor Name',
    email: 'visitor@yesinternet.demo',
    subject: 'Group quote request',
    message: 'Could you share options for a family trip of 6 travelers?',
    language: 'en',
  });
  assert.equal(submit.status, 201);

  const list = await request(app)
    .get('/api/contact')
    .set('Authorization', `Bearer ${agentToken}`);
  assert.equal(list.status, 200);
  assert.equal(list.body.data.length, 1);

  const update = await request(app)
    .patch(`/api/contact/${submit.body.data._id}`)
    .set('Authorization', `Bearer ${agentToken}`)
    .send({ status: 'resolved', agentNote: 'Sent sample details' });
  assert.equal(update.status, 200);
  assert.equal(update.body.data.status, 'resolved');
});

test('Admin analytics returns accurate MongoDB totals', async () => {
  const res = await request(app)
    .get('/api/admin/analytics')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.totals.totalDestinations, 1);
  assert.equal(res.body.data.totals.totalOffers, 1);
  assert.equal(res.body.data.totals.totalBookings, 1);
  assert.equal(res.body.data.totals.totalConversations, 1);
  assert.equal(res.body.data.totals.totalRecommendations, 1);
});
