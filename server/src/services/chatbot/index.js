import crypto from 'crypto';
import { ChatMessage } from '../../models/ChatMessage.js';
import { Conversation } from '../../models/Conversation.js';
import { ApiError } from '../../utils/ApiError.js';
import { normalizeLang } from '../../utils/localize.js';
import { generateLlmResponse } from '../llm/index.js';
import { buildFallbackChatReply, buildGroundedSystemPrompt } from './prompts.js';
import {
  retrieveGroundedContext,
  serializeDestinationCard,
  serializeFlightCard,
  serializeHotelCard,
  serializeOfferCard,
} from './retriever.js';

export const handleChatMessage = async ({
  conversationId = null,
  sessionId = null,
  message,
  language = 'fr',
  user = null,
}) => {
  const lang = normalizeLang(language);
  const resolvedSessionId = sessionId || (user ? `user-${user._id}` : `guest-${crypto.randomUUID()}`);

  let conversation = null;
  if (conversationId) {
    conversation = await Conversation.findById(conversationId);
    if (!conversation) throw ApiError.notFound('Conversation not found');
    if (user) {
      const isOwner = conversation.userId && String(conversation.userId) === String(user._id);
      const isGuestSameSession = !conversation.userId && sessionId && conversation.sessionId === sessionId;
      if (!isOwner && !isGuestSameSession && user.role !== 'admin') {
        throw ApiError.forbidden('You cannot access this conversation');
      }
      if (!conversation.userId && isGuestSameSession) {
        conversation.userId = user._id;
      }
    } else if (conversation.userId || conversation.sessionId !== resolvedSessionId) {
      throw ApiError.forbidden('You cannot access this conversation');
    }
  } else {
    conversation = new Conversation({
      userId: user ? user._id : null,
      sessionId: resolvedSessionId,
      title: message.slice(0, 60) + (message.length > 60 ? '...' : ''),
      language: lang,
      messages: [],
    });
  }

  // 1. Retrieve live verified records from MongoDB
  const context = await retrieveGroundedContext({ message, language: lang });

  // 2. Append user message
  conversation.messages.push({
    role: 'user',
    content: message,
    language: lang,
    referencedOfferIds: [],
    referencedHotelIds: [],
    referencedFlightIds: [],
    referencedDestinationIds: [],
    meta: { provider: 'user', model: '', grounded: true, fallbackUsed: false },
    createdAt: new Date(),
  });

  // 3. Build history (last 8 turns) & call LLM with strict grounding
  const recentHistory = conversation.messages.slice(-8).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const systemPrompt = buildGroundedSystemPrompt({ context, language: lang });
  const llmResult = await generateLlmResponse({
    systemPrompt,
    messages: recentHistory,
    temperature: 0.2,
    maxTokens: 700,
  });

  const usedFallback = !(llmResult.ok && llmResult.text);
  const assistantText = usedFallback
    ? buildFallbackChatReply({ context, language: lang })
    : llmResult.text;

  const referencedOfferIds = context.offers.slice(0, 4).map((o) => o._id);
  const referencedHotelIds = context.hotels.slice(0, 4).map((h) => h._id);
  const referencedFlightIds = context.flights.slice(0, 4).map((f) => f._id);
  const destinationRefs = context.matchedDestinations?.length
    ? context.matchedDestinations.slice(0, 4)
    : context.intent?.hotel || context.intent?.flight
      ? []
      : (context.destinations || []).slice(0, 3);
  const referencedDestinationIds = destinationRefs.map((d) => d._id);

  const meta = {
    provider: usedFallback ? 'mongodb_fallback' : llmResult.provider,
    model: usedFallback ? '' : llmResult.model,
    grounded: true,
    fallbackUsed: usedFallback,
  };

  conversation.messages.push({
    role: 'assistant',
    content: assistantText,
    language: lang,
    referencedOfferIds,
    referencedHotelIds,
    referencedFlightIds,
    referencedDestinationIds,
    meta,
    createdAt: new Date(),
  });

  conversation.language = lang;
  conversation.lastMessageAt = new Date();
  await conversation.save();

  // 4. Persist normalized ChatMessages collection (for audit & future analytics)
  try {
    await ChatMessage.insertMany([
      {
        conversationId: conversation._id,
        userId: user ? user._id : null,
        sessionId: conversation.sessionId,
        role: 'user',
        content: message,
        language: lang,
        referencedOfferIds: [],
        referencedHotelIds: [],
        referencedFlightIds: [],
        referencedDestinationIds: [],
        meta: { provider: 'user', model: '', grounded: true, fallbackUsed: false },
      },
      {
        conversationId: conversation._id,
        userId: user ? user._id : null,
        sessionId: conversation.sessionId,
        role: 'assistant',
        content: assistantText,
        language: lang,
        referencedOfferIds,
        referencedHotelIds,
        referencedFlightIds,
        referencedDestinationIds,
        meta,
      },
    ]);
  } catch {
    // ChatMessage persistence is non-blocking for the chat response
  }

  return {
    conversationId: conversation._id,
    sessionId: conversation.sessionId,
    title: conversation.title,
    reply: {
      role: 'assistant',
      content: assistantText,
      language: lang,
      meta,
      createdAt: conversation.messages[conversation.messages.length - 1].createdAt,
    },
    referencedOffers: context.offers.slice(0, 4).map((o) => serializeOfferCard(o, lang)),
    referencedHotels: context.hotels.slice(0, 4).map((h) => serializeHotelCard(h, lang)),
    referencedFlights: context.flights.slice(0, 4).map((f) => serializeFlightCard(f, lang)),
    referencedDestinations: destinationRefs.slice(0, 4).map((d) => serializeDestinationCard(d, lang)),
    currency: 'TND',
  };
};
