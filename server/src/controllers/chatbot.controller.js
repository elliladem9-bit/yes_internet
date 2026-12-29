import { Conversation } from '../models/Conversation.js';
import { Destination } from '../models/Destination.js';
import { Flight } from '../models/Flight.js';
import { Hotel } from '../models/Hotel.js';
import { Offer } from '../models/Offer.js';
import { handleChatMessage } from '../services/chatbot/index.js';
import {
  serializeDestinationCard,
  serializeFlightCard,
  serializeHotelCard,
  serializeOfferCard,
} from '../services/chatbot/retriever.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { normalizeLang } from '../utils/localize.js';

export const sendChatMessage = asyncHandler(async (req, res) => {
  const result = await handleChatMessage({
    conversationId: req.body.conversationId || null,
    sessionId: req.body.sessionId || null,
    message: req.body.message,
    language: req.body.language,
    user: req.user || null,
  });

  res.json({ success: true, data: result });
});

export const listMyConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ userId: req.user._id })
    .sort({ lastMessageAt: -1 })
    .limit(40)
    .select('title language sessionId lastMessageAt messages createdAt')
    .lean();

  const summary = conversations.map((c) => ({
    _id: c._id,
    title: c.title,
    language: c.language,
    sessionId: c.sessionId,
    messageCount: c.messages?.length || 0,
    lastMessage: c.messages?.[c.messages.length - 1]?.content?.slice(0, 120) || '',
    lastMessageAt: c.lastMessageAt,
    createdAt: c.createdAt,
  }));

  res.json({ success: true, data: summary });
});

export const getConversationById = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id).lean();
  if (!conversation) throw ApiError.notFound('Conversation not found');

  const isOwner = conversation.userId && String(conversation.userId) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw ApiError.forbidden('You cannot access this conversation');
  }

  const collectIds = (field) =>
    Array.from(
      new Set((conversation.messages || []).flatMap((m) => m[field] || []).map(String))
    );

  const offerIds = collectIds('referencedOfferIds');
  const hotelIds = collectIds('referencedHotelIds');
  const flightIds = collectIds('referencedFlightIds');
  const destinationIds = collectIds('referencedDestinationIds');

  const [offers, hotels, flights, destinations] = await Promise.all([
    offerIds.length ? Offer.find({ _id: { $in: offerIds } }).populate('destinationId').lean() : [],
    hotelIds.length ? Hotel.find({ _id: { $in: hotelIds } }).populate('destinationId').lean() : [],
    flightIds.length ? Flight.find({ _id: { $in: flightIds } }).populate('airlineId').lean() : [],
    destinationIds.length ? Destination.find({ _id: { $in: destinationIds } }).lean() : [],
  ]);

  const toMap = (docs) => new Map(docs.map((d) => [String(d._id), d]));
  const offerMap = toMap(offers);
  const hotelMap = toMap(hotels);
  const flightMap = toMap(flights);
  const destinationMap = toMap(destinations);
  const lang = normalizeLang(req.query.language || conversation.language);

  const messages = (conversation.messages || []).map((m) => {
    const msgLang = m.language || lang;
    return {
      ...m,
      referencedOffers: (m.referencedOfferIds || [])
        .map((id) => offerMap.get(String(id)))
        .filter(Boolean)
        .map((o) => serializeOfferCard(o, msgLang)),
      referencedHotels: (m.referencedHotelIds || [])
        .map((id) => hotelMap.get(String(id)))
        .filter(Boolean)
        .map((h) => serializeHotelCard(h, msgLang)),
      referencedFlights: (m.referencedFlightIds || [])
        .map((id) => flightMap.get(String(id)))
        .filter(Boolean)
        .map((f) => serializeFlightCard(f, msgLang)),
      referencedDestinations: (m.referencedDestinationIds || [])
        .map((id) => destinationMap.get(String(id)))
        .filter(Boolean)
        .map((d) => serializeDestinationCard(d, msgLang)),
    };
  });

  res.json({ success: true, data: { ...conversation, messages } });
});

export const deleteConversationById = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) throw ApiError.notFound('Conversation not found');

  const isOwner = conversation.userId && String(conversation.userId) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw ApiError.forbidden('You cannot delete this conversation');
  }

  await conversation.deleteOne();
  res.json({ success: true, message: 'Conversation deleted successfully' });
});
