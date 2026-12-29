import {
  Bot,
  Clock,
  ExternalLink,
  History,
  Loader2,
  MapPin,
  MessageSquare,
  Plane,
  Plus,
  Send,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { aiService } from '../../services/api.js';
import {
  cabinClassLabel,
  formatCurrency,
  formatDate,
  formatDuration,
  formatTime,
} from '../../utils/format.js';
import { SmartImage } from '../common/SmartImage.jsx';

const getGuestSessionId = () => {
  try {
    let id = sessionStorage.getItem('yi_chat_session');
    if (!id) {
      id = `guest-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
      sessionStorage.setItem('yi_chat_session', id);
    }
    return id;
  } catch {
    return `guest-${Date.now().toString(36)}`;
  }
};

const ReferenceCards = ({ message, onNavigate, language, t }) => {
  const { referencedHotels = [], referencedFlights = [], referencedDestinations = [], referencedOffers = [] } = message;

  return (
    <div className="mt-2 w-full space-y-2">
      {referencedHotels.map((h) => (
        <Link
          key={h._id}
          to={h.href || `/hotels/${h.slug || h._id}`}
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5 transition hover:border-brand-cyan hover:shadow-sm"
        >
          <SmartImage
            src={h.image}
            alt={h.name}
            className="h-14 w-14 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-brand-navy">{h.name}</p>
            <p className="flex items-center gap-1 truncate text-[11px] text-slate-500">
              <MapPin className="h-3 w-3 shrink-0" />
              {[h.destination, h.country].filter(Boolean).join(', ')}
            </p>
            <p className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-600">
              {h.starRating > 0 && (
                <span className="inline-flex items-center gap-0.5">
                  <Star className="h-3 w-3 fill-brand-amber text-brand-amber" />
                  {h.starRating}
                </span>
              )}
              {h.guestRating > 0 && <span>{h.guestRating}/10</span>}
              <span className="font-bold text-brand-cyan">
                {t('chatbot.perNightFrom', {
                  price: formatCurrency(h.minRoomPrice ?? h.pricePerNight, h.currency || 'TND', language),
                  defaultValue: 'dès {{price}} / nuit',
                })}
              </span>
            </p>
          </div>
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-brand-cyan" />
        </Link>
      ))}

      {referencedFlights.map((f) => (
        <Link
          key={f._id}
          to={f.href || `/flights?origin=${f.originCode}&destination=${f.destinationCode}`}
          onClick={onNavigate}
          className="block rounded-xl border border-slate-200 bg-white p-2.5 transition hover:border-brand-cyan hover:shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 truncate text-xs font-bold text-brand-navy">
              <Plane className="h-3.5 w-3.5 shrink-0 text-brand-cyan" />
              {f.originCity || f.originCode} ({f.originCode}) → {f.destinationCity || f.destinationCode} ({f.destinationCode})
            </p>
            <span className="shrink-0 text-xs font-bold text-brand-cyan">
              {formatCurrency(f.price, f.currency || 'TND', language)}
            </span>
          </div>
          <p className="mt-1 truncate text-[11px] text-slate-500">
            {[f.airline, f.flightNumber].filter(Boolean).join(' · ')}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatDate(f.departureTime, language)} · {formatTime(f.departureTime, language)} →{' '}
              {formatTime(f.arrivalTime, language)}
            </span>
            <span>{formatDuration(f.durationMinutes)}</span>
            <span>
              {f.stops === 0
                ? t('flights.direct', 'Direct')
                : t('flights.stopsCount', { count: f.stops, defaultValue: '{{count}} escale(s)' })}
            </span>
            <span>{cabinClassLabel(f.cabinClass, t)}</span>
            {f.isDemo && (
              <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                {t('common.demoBadge', 'Démo')}
              </span>
            )}
          </p>
        </Link>
      ))}

      {referencedDestinations.map((d) => (
        <Link
          key={d._id}
          to={d.href || `/destinations/${d.slug}`}
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5 transition hover:border-brand-cyan hover:shadow-sm"
        >
          <SmartImage
            src={d.coverImage}
            alt={d.name}
            className="h-14 w-14 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-brand-navy">{d.name}</p>
            <p className="truncate text-[11px] text-slate-500">
              {[d.country].filter(Boolean).join(' · ')}
            </p>
          </div>
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-brand-cyan" />
        </Link>
      ))}

      {referencedOffers.map((o) => (
        <Link
          key={o._id}
          to={o.href || `/offers/${o.slug || o._id}`}
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5 transition hover:border-brand-cyan hover:shadow-sm"
        >
          {o.image && (
            <SmartImage
              src={o.image}
              alt={o.title}
              className="h-12 w-12 shrink-0 rounded-lg object-cover"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-brand-navy">{o.title}</p>
            <p className="text-[11px] text-slate-500">
              {formatCurrency(o.pricePerPerson, o.currency || 'TND', language)} · {o.durationDays}{' '}
              {t('common.days')} · {o.availableSeats} {t('common.seatsLeft')}
            </p>
          </div>
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-brand-cyan" />
        </Link>
      ))}
    </div>
  );
};

export const ChatWidget = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    const onOpenWithPrompt = (e) => {
      setOpen(true);
      if (e?.detail?.prompt) {
        setInput(e.detail.prompt);
      }
    };
    window.addEventListener('yi:open-chat', onOpenWithPrompt);
    return () => window.removeEventListener('yi:open-chat', onOpenWithPrompt);
  }, []);

  useEffect(() => {
    if (open && !showHistory) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, sending, showHistory]);

  const loadHistoryList = async () => {
    if (!user) return;
    setHistoryLoading(true);
    try {
      const list = await aiService.myConversations();
      setHistory(Array.isArray(list) ? list : []);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const toggleHistory = () => {
    const next = !showHistory;
    setShowHistory(next);
    if (next) loadHistoryList();
  };

  const openConversation = async (id) => {
    setHistoryLoading(true);
    try {
      const conv = await aiService.getConversation(id, language);
      setConversationId(conv._id);
      setMessages(
        (conv.messages || []).map((m) => ({
          role: m.role,
          content: m.content,
          meta: m.meta,
          referencedOffers: m.referencedOffers || [],
          referencedHotels: m.referencedHotels || [],
          referencedFlights: m.referencedFlights || [],
          referencedDestinations: m.referencedDestinations || [],
          createdAt: m.createdAt,
        }))
      );
      setShowHistory(false);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: err?.message || t('common.error'), isError: true },
      ]);
      setShowHistory(false);
    } finally {
      setHistoryLoading(false);
    }
  };

  const deleteConversation = async (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await aiService.deleteConversation(id);
      setHistory((prev) => prev.filter((c) => c._id !== id));
      if (conversationId === id) resetChat();
    } catch {
      // ignore
    }
  };

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    const userMsg = {
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    setShowHistory(false);

    try {
      const res = await aiService.sendMessage({
        conversationId,
        sessionId: user ? undefined : getGuestSessionId(),
        message: text,
        language,
      });

      setConversationId(res.conversationId);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply.content,
          meta: res.reply.meta,
          referencedOffers: res.referencedOffers || [],
          referencedHotels: res.referencedHotels || [],
          referencedFlights: res.referencedFlights || [],
          referencedDestinations: res.referencedDestinations || [],
          createdAt: res.reply.createdAt,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err?.message || t('common.error'),
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const resetChat = () => {
    setConversationId(null);
    setMessages([]);
    setShowHistory(false);
  };

  const quickPrompts = [
    t('chatbot.quick1', 'Hôtel à Hammamet 3 nuits budget 500 DT'),
    t('chatbot.quick4', 'Je veux voyager en Turquie.'),
    t('chatbot.quick2'),
    t('chatbot.quick3'),
  ];

  return (
    <>
      {/* Floating launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-6 end-6 z-40 inline-flex items-center gap-2.5 rounded-full bg-brand-navy px-5 py-3.5 text-sm font-bold text-white shadow-soft transition-all hover:scale-105 hover:bg-brand-cyan"
          aria-label={t('chatbot.title')}
        >
          <MessageSquare className="h-5 w-5 text-brand-amber" />
          <span className="hidden sm:inline">{t('chatbot.title')}</span>
        </button>
      )}

      {/* Drawer Panel */}
      {open && (
        <div className="fixed bottom-4 end-4 z-50 flex h-[620px] max-h-[85vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-brand-navy px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-cyan/30 text-brand-amber">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">{t('chatbot.title')}</h3>
                <p className="text-[11px] text-sky-200">{t('chatbot.subtitle')}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {user && (
                <button
                  type="button"
                  onClick={toggleHistory}
                  title={t('chatbot.history', 'Historique')}
                  className={`rounded-lg p-1.5 transition hover:bg-white/10 hover:text-white ${
                    showHistory ? 'bg-white/15 text-white' : 'text-slate-300'
                  }`}
                >
                  <History className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={resetChat}
                title={t('chatbot.newChat')}
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* History panel */}
          {showHistory ? (
            <div className="flex-1 overflow-y-auto bg-brand-surface p-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                {t('chatbot.history', 'Historique')}
              </p>
              {historyLoading && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-brand-cyan" />
                  <span>{t('common.loading')}</span>
                </div>
              )}
              {!historyLoading && history.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center text-xs text-slate-500">
                  {t('chatbot.noHistory', 'Aucune conversation enregistrée pour le moment.')}
                </p>
              )}
              <div className="space-y-2">
                {history.map((c) => (
                  <div
                    key={c._id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openConversation(c._id)}
                    onKeyDown={(e) => e.key === 'Enter' && openConversation(c._id)}
                    className="flex cursor-pointer items-start gap-2 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-brand-cyan"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-brand-navy">{c.title}</p>
                      <p className="truncate text-[11px] text-slate-500">{c.lastMessage}</p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        {formatDate(c.lastMessageAt || c.createdAt, language)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => deleteConversation(c._id, e)}
                      className="rounded-lg p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      title={t('common.delete')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Messages */}
              <div className="flex-1 space-y-4 overflow-y-auto bg-brand-surface p-4">
                <div className="rounded-2xl rounded-ts-sm border border-slate-200 bg-white p-3.5 text-sm text-slate-700 shadow-sm">
                  {t('chatbot.greeting')}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {quickPrompts.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => sendMessage(p)}
                        className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-medium text-brand-cyan transition hover:bg-brand-cyan hover:text-white"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                {messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        m.role === 'user'
                          ? 'rounded-te-sm bg-brand-cyan text-white'
                          : m.isError
                          ? 'border border-red-200 bg-red-50 text-red-700'
                          : 'rounded-ts-sm border border-slate-200 bg-white text-slate-800 shadow-sm'
                      }`}
                    >
                      {m.content}
                      {m.role === 'assistant' && m.meta && !m.isError && (
                        <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          <ShieldCheck className="h-3 w-3" />
                          {m.meta.fallbackUsed
                            ? t('chatbot.fallbackBadge')
                            : t('chatbot.verifiedBadge')}
                        </div>
                      )}
                    </div>

                    {m.role === 'assistant' && !m.isError && (
                      <ReferenceCards
                        message={m}
                        onNavigate={() => setOpen(false)}
                        language={language}
                        t={t}
                      />
                    )}
                  </div>
                ))}

                {sending && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-brand-cyan" />
                    <span>{t('common.loading')}</span>
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {/* Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t('chatbot.placeholder')}
                  maxLength={1200}
                  className="input-field flex-1 py-2"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || sending}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-cyan text-white transition hover:bg-brand-navy disabled:opacity-50"
                  aria-label={t('chatbot.send')}
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
};
